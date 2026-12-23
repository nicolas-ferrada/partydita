import type { RoomConnection, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import type { Plaza, TableId } from '@partydita/plaza';
import { describe, expect, it } from 'vitest';
import { createPlay, ENTRY_WAIT } from './play';
import type { RoomsState } from './rooms';
import { createViews, type View } from './views';

const ROOM: RoomRef = { roomId: 'r1', code: 'KMRT' };

/** A connection whose state the test sets, and how many still follow it. */
function fakeConnection(start: RoomConnectionState = { phase: 'connecting' }) {
	let state = start;
	const runs = new Set<(state: RoomConnectionState) => void>();
	const connection = {
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		get state() {
			return state;
		},
	} as unknown as RoomConnection;
	return {
		connection,
		set(next: RoomConnectionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
		following: () => runs.size,
	};
}

const IN = { phase: 'in', room: {} } as unknown as RoomConnectionState;

/** Timers the test runs, the entry's wait among them, which says how long it is. */
function fakeTimers() {
	const due = new Map<number, { readonly ms: number; readonly run: () => void }>();
	let last = 0;
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		timers,
		/** Runs every timer due by then, `ms` after it was set. */
		pass(ms: number) {
			for (const [id, timer] of [...due]) {
				if (timer.ms > ms) continue;
				due.delete(id);
				timer.run();
			}
		},
		pending: () => due.size,
	};
}

/** The player's own room, whose stay `stay` drives. */
const home = (stay: ReturnType<typeof fakeConnection>): RoomsState => ({
	kind: 'room',
	room: ROOM,
	way: 'mine',
	connection: stay.connection,
});

const ON_ITS_WAY: RoomsState = { kind: 'finding', way: 'mine' };
const REFUSED: RoomsState = { kind: 'failed', failure: 'room.tooManyRooms' };

/**
 * Rooms the test moves, as a store: "Try again", where home couldn't come, sets them on their way
 * home, as the page's do.
 */
function fakeRooms(start: RoomsState, calls: string[] = []) {
	let state = start;
	const runs = new Set<(state: RoomsState) => void>();
	const set = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		get state() {
			return state;
		},
		retry: async () => {
			calls.push('retry');
			if (state.kind === 'failed') set(ON_ITS_WAY);
		},
		set,
		following: () => runs.size,
	};
}

/** Play over rooms and views the test drives, and what it asked of them. */
function setUp(start: RoomsState) {
	const calls: string[] = [];
	const rooms = fakeRooms(start, calls);
	let view: View = { kind: 'plaza' };
	let covered = false;
	const clock = fakeTimers();
	const play = createPlay({
		rooms,
		views: {
			get state() {
				return { view };
			},
			sit: (table: TableId) => {
				if (view.kind !== 'plaza' || covered) return;
				calls.push(`sit ${table}`);
				view = { kind: 'table', table, plazaHidden: false, audience: false };
			},
			back: () => {
				if (view.kind !== 'table') return;
				calls.push('back');
				view = { kind: 'plaza' };
			},
		},
		table: 'games',
		covered: () => covered,
		timers: clock.timers,
	});
	return {
		play,
		rooms,
		calls,
		clock,
		cover: (on: boolean) => void (covered = on),
		atTable: () =>
			void (view = { kind: 'table', table: 'games', plazaHidden: false, audience: false }),
		backToPlaza: () => void (view = { kind: 'plaza' }),
		view: () => view.kind,
	};
}

/** Lets what follows a change settle. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe('createPlay', () => {
	it('sits the player at their room’s table, from anywhere in the plaza', () => {
		const { connection } = fakeConnection(IN);
		const { play, calls } = setUp({ kind: 'room', room: ROOM, way: 'mine', connection });
		play.press();
		expect(calls).toEqual(['sit games']);
	});

	it('sits the player at once while their room is on its way, until it has them', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls, view } = setUp(ON_ITS_WAY);
		play.press();
		expect(calls).toEqual(['sit games']);
		rooms.set(home(stay));
		await settle();
		// Still getting in, at the table.
		expect(view()).toBe('table');
		expect(stay.following()).toBe(1);
		stay.set(IN);
		await settle();
		// In: the table's panel shows the game choice, and nothing else happens.
		expect(calls).toEqual(['sit games']);
		expect(view()).toBe('table');
		expect(stay.following()).toBe(0);
		expect(rooms.following()).toBe(0);
	});

	it('keeps the player at the table where the room lets them in as it comes', async () => {
		const stay = fakeConnection(IN);
		const { play, rooms, calls, view } = setUp(ON_ITS_WAY);
		play.press();
		rooms.set(home(stay));
		await settle();
		expect(calls).toEqual(['sit games']);
		expect(view()).toBe('table');
		expect(stay.following()).toBe(0);
	});

	it('waits on through a link that found no room, as home comes in its place', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls, view } = setUp({ kind: 'finding', way: 'code', code: 'KMRT' });
		play.press();
		rooms.set({ kind: 'finding', way: 'mine', back: 'room.gone' });
		rooms.set(home(stay));
		stay.set(IN);
		await settle();
		expect(calls).toEqual(['sit games']);
		expect(view()).toBe('table');
	});

	it('where home couldn’t come, goes home again first, and sits the player meanwhile', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls, view } = setUp(REFUSED);
		play.press();
		// In the same press, the request first: the table's panel says the room is on its way.
		expect(calls).toEqual(['retry', 'sit games']);
		expect(rooms.state).toEqual(ON_ITS_WAY);
		rooms.set(home(stay));
		stay.set(IN);
		await settle();
		expect(calls).toEqual(['retry', 'sit games']);
		expect(view()).toBe('table');
	});

	it('takes the player back to the plaza where no room comes, for Friends to say why', async () => {
		for (const end of [
			REFUSED,
			// The session ended meanwhile.
			{ kind: 'waiting' },
		] as RoomsState[]) {
			const { play, rooms, calls, view } = setUp(ON_ITS_WAY);
			play.press();
			expect(view()).toBe('table');
			rooms.set(end);
			await settle();
			expect(calls, end.kind).toEqual(['sit games', 'back']);
			expect(view()).toBe('plaza');
			expect(rooms.following()).toBe(0);
		}
	});

	it('keeps the player at the table under the maintenance screen, where home is still on its way', async () => {
		const { play, calls, view } = setUp(ON_ITS_WAY);
		play.press();
		await settle();
		expect(calls).toEqual(['sit games']);
		expect(view()).toBe('table');
	});

	it('takes the player back to the plaza at a door, or out of the room that came', async () => {
		for (const end of [
			{ phase: 'door', streamers: ['Ana'] },
			{ phase: 'out', exit: { why: 'gone' } },
		] as RoomConnectionState[]) {
			const stay = fakeConnection();
			const { play, rooms, calls, view } = setUp(ON_ITS_WAY);
			play.press();
			rooms.set(home(stay));
			stay.set(end);
			stay.set(IN);
			await settle();
			expect(calls, end.phase).toEqual(['sit games', 'back']);
			expect(view()).toBe('plaza');
			expect(stay.following()).toBe(0);
		}
	});

	it('leaves a player who went back meanwhile in the plaza, whatever the room comes to', async () => {
		const stay = fakeConnection();
		const inTime = setUp(ON_ITS_WAY);
		inTime.play.press();
		inTime.backToPlaza();
		inTime.rooms.set(home(stay));
		stay.set(IN);
		await settle();
		expect(inTime.calls).toEqual(['sit games']);
		expect(inTime.view()).toBe('plaza');
		const failed = setUp(ON_ITS_WAY);
		failed.play.press();
		failed.backToPlaza();
		failed.rooms.set(REFUSED);
		await settle();
		expect(failed.calls).toEqual(['sit games']);
	});

	it('sits the player again while the room is on its way, and waits for it once', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls, backToPlaza } = setUp(REFUSED);
		play.press();
		// At the table already: nothing.
		play.press();
		backToPlaza();
		play.press();
		expect(calls).toEqual(['retry', 'sit games', 'sit games']);
		expect(rooms.following()).toBe(1);
		rooms.set(home(stay));
		stay.set(IN);
		await settle();
		expect(calls).toEqual(['retry', 'sit games', 'sit games']);
		expect(rooms.following()).toBe(0);
	});

	it('does nothing at a table, under a cover, or before the player may play', () => {
		const { connection } = fakeConnection(IN);
		const inRoom = setUp({ kind: 'room', room: ROOM, way: 'code', connection });
		inRoom.atTable();
		inRoom.play.press();
		inRoom.backToPlaza();
		inRoom.cover(true);
		inRoom.play.press();
		expect(inRoom.calls).toEqual([]);
		const waiting = setUp({ kind: 'waiting' });
		waiting.play.press();
		expect(waiting.calls).toEqual([]);
		const covered = setUp(REFUSED);
		covered.cover(true);
		covered.play.press();
		expect(covered.calls).toEqual([]);
	});
});

describe('the entry’s Play', () => {
	const WAITING: RoomsState = { kind: 'waiting' };
	const PUBLIC_ON_ITS_WAY: RoomsState = { kind: 'finding', way: 'public' };

	/** The public room the start found, whose stay `stay` drives. */
	const publicRoom = (stay: ReturnType<typeof fakeConnection>): RoomsState => ({
		kind: 'room',
		room: ROOM,
		way: 'public',
		connection: stay.connection,
	});

	/** What the table shows first, loading: the rooms it was asked for, and the hand that settles it. */
	function tableCode() {
		const asked: RoomSnapshot[] = [];
		let settle: () => void = () => {};
		const ready = (room: RoomSnapshot) => {
			asked.push(room);
			return new Promise<void>((resolve) => (settle = resolve));
		};
		return { ready, asked, came: () => settle() };
	}

	/** Whether the entry stays, as Play says it now. */
	const entering = (play: ReturnType<typeof setUp>['play']) => play.entering.state;

	it('keeps the entry until the public room has the player and its table’s first look came, then sits them', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls, view, clock } = setUp(WAITING);
		const code = tableCode();
		// The press sends its request: nobody is in yet, and the entry stays, pressed.
		play.pressFromEntry(code.ready);
		expect(entering(play)).toBe(true);
		rooms.set(PUBLIC_ON_ITS_WAY);
		rooms.set(publicRoom(stay));
		await settle();
		expect(calls).toEqual([]);
		expect(code.asked).toEqual([]);
		// In: what its table shows first is asked for, for that room, and the entry waits for it.
		stay.set(IN);
		await settle();
		expect(code.asked).toEqual([(IN as { room: RoomSnapshot }).room]);
		expect(calls).toEqual([]);
		expect(entering(play)).toBe(true);
		code.came();
		await settle();
		// The entry goes as the player sits: the table opens ready, with no second press.
		expect(calls).toEqual(['sit games']);
		expect(view()).toBe('table');
		expect(entering(play)).toBe(false);
		expect(clock.pending()).toBe(0);
		expect(rooms.following()).toBe(0);
		expect(stay.following()).toBe(0);
	});

	it('sits the player at once where the table’s first look came before the room', async () => {
		const { play, rooms, calls } = setUp(WAITING);
		play.pressFromEntry(() => Promise.resolve());
		rooms.set(publicRoom(fakeConnection(IN)));
		await settle();
		expect(calls).toEqual(['sit games']);
		expect(entering(play)).toBe(false);
	});

	it('leaves every other start in the plaza, the entry going: with friends, a link, home, or none at all', async () => {
		for (const start of [
			// "Create a room with friends", streamer mode or the Daily Trivia's link: their own room.
			{ kind: 'finding', way: 'mine' },
			// An entry opened from a room's link: its room.
			{ kind: 'finding', way: 'code', code: 'KMRT' },
			{ kind: 'finding', way: 'activity' },
			{ kind: 'room', room: ROOM, way: 'mine', connection: fakeConnection(IN).connection },
			REFUSED,
			{ kind: 'suspended', ban: { reason: 'other', until: null } },
		] as RoomsState[]) {
			const { play, rooms, calls, view, clock } = setUp(WAITING);
			play.pressFromEntry(() => Promise.resolve());
			rooms.set(start);
			await settle();
			expect(calls, JSON.stringify(start)).toEqual([]);
			expect(view()).toBe('plaza');
			expect(entering(play)).toBe(false);
			expect(clock.pending()).toBe(0);
			expect(rooms.following()).toBe(0);
		}
	});

	it('keeps the entry through a public room that didn’t come, and sits the player at their own room’s table', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls, view } = setUp(WAITING);
		const code = tableCode();
		play.pressFromEntry(code.ready);
		rooms.set(PUBLIC_ON_ITS_WAY);
		// The servers full, say: the start takes the player to their own room, with nothing said.
		rooms.set({ kind: 'finding', way: 'mine' });
		rooms.set({ kind: 'room', room: ROOM, way: 'mine', connection: stay.connection });
		stay.set(IN);
		await settle();
		expect(calls).toEqual([]);
		expect(entering(play)).toBe(true);
		code.came();
		await settle();
		expect(calls).toEqual(['sit games']);
		expect(view()).toBe('table');
		expect(entering(play)).toBe(false);
	});

	it('sits nobody where the entry wasn’t pressed, as a player who comes back signed in', () => {
		const { play, rooms, calls } = setUp(WAITING);
		rooms.set(PUBLIC_ON_ITS_WAY);
		expect(calls).toEqual([]);
		expect(entering(play)).toBe(false);
	});

	it('leaves the player in the plaza where the public room never lets them in, or stops at its door', async () => {
		for (const end of [
			{ phase: 'out', exit: { why: 'gone' } },
			{ phase: 'door', streamers: ['Luna'] },
		] as RoomConnectionState[]) {
			const stay = fakeConnection();
			const { play, rooms, calls, view } = setUp(WAITING);
			play.pressFromEntry(() => Promise.resolve());
			rooms.set(PUBLIC_ON_ITS_WAY);
			rooms.set(publicRoom(stay));
			stay.set(end);
			await settle();
			expect(calls, end.phase).toEqual([]);
			expect(view()).toBe('plaza');
			expect(entering(play)).toBe(false);
			expect(stay.following()).toBe(0);
		}
	});

	it('opens no table under the entry meanwhile: a tap on the table, or Play', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls } = setUp(WAITING);
		const code = tableCode();
		play.pressFromEntry(code.ready);
		rooms.set(publicRoom(stay));
		play.press();
		play.sit('games');
		expect(calls).toEqual([]);
		stay.set(IN);
		code.came();
		await settle();
		expect(calls).toEqual(['sit games']);
	});

	it('sits nobody under a cover as the table gets ready, nor later', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls, cover } = setUp(WAITING);
		const code = tableCode();
		play.pressFromEntry(code.ready);
		rooms.set(publicRoom(stay));
		stay.set(IN);
		cover(true);
		code.came();
		await settle();
		cover(false);
		stay.set({ ...IN });
		await settle();
		expect(calls).toEqual([]);
		expect(entering(play)).toBe(false);
		expect(rooms.following()).toBe(0);
	});

	it('past its wait, lets the entry go and sits the player as the room is on its way, as any press does', async () => {
		const stay = fakeConnection();
		const { play, rooms, calls, clock } = setUp(WAITING);
		play.pressFromEntry(tableCode().ready);
		rooms.set(PUBLIC_ON_ITS_WAY);
		clock.pass(ENTRY_WAIT - 1);
		expect(entering(play)).toBe(true);
		clock.pass(ENTRY_WAIT);
		expect(entering(play)).toBe(false);
		// The table at once, the room on its way, as Play's press takes it there.
		expect(calls).toEqual(['sit games']);
		rooms.set(publicRoom(stay));
		stay.set(IN);
		await settle();
		expect(calls).toEqual(['sit games']);
		expect(rooms.following()).toBe(0);
	});

	it('past its wait with the room in, sits the player whatever its table still waits for', async () => {
		const { play, rooms, calls, clock } = setUp(WAITING);
		play.pressFromEntry(tableCode().ready);
		rooms.set(publicRoom(fakeConnection(IN)));
		await settle();
		expect(calls).toEqual([]);
		clock.pass(ENTRY_WAIT);
		expect(calls).toEqual(['sit games']);
		expect(entering(play)).toBe(false);
	});

	it('past its wait before the player is in, lets the entry go, and sits them once their start begins', async () => {
		const { play, rooms, calls, clock } = setUp(WAITING);
		play.pressFromEntry(tableCode().ready);
		clock.pass(ENTRY_WAIT);
		expect(entering(play)).toBe(false);
		expect(calls).toEqual([]);
		rooms.set(PUBLIC_ON_ITS_WAY);
		await settle();
		expect(calls).toEqual(['sit games']);
	});

	it('waits for the start of the last press alone, as after a nickname the server refused', async () => {
		const { play, rooms, calls, clock } = setUp(WAITING);
		play.pressFromEntry(tableCode().ready);
		play.pressFromEntry(() => Promise.resolve());
		await settle();
		expect(entering(play)).toBe(true);
		// Its rooms and its stay, and one wait.
		expect(rooms.following()).toBe(2);
		expect(clock.pending()).toBe(1);
		rooms.set(publicRoom(fakeConnection(IN)));
		await settle();
		expect(calls).toEqual(['sit games']);
	});
});

describe('every way to the table', () => {
	/**
	 * Play over the views as the page has them, driving a plaza whose table the test taps, and rooms
	 * that stand at `start`. Each time the player sits, what the rooms hold then: what the table's
	 * panel draws on its first frame.
	 */
	function onThePage(start: RoomsState) {
		const rooms = fakeRooms(start);
		const views = createViews(() => false);
		const play = createPlay({
			rooms,
			views,
			table: 'games',
			covered: () => false,
			timers: fakeTimers().timers,
		});
		let tap: (table: TableId) => void = () => {};
		const plaza = {
			sitAt() {},
			standUp() {},
			start() {},
			stop() {},
			onTableTap(listener: (table: TableId) => void) {
				tap = listener;
				return () => {};
			},
		} as unknown as Plaza;
		views.connect(plaza, play.sit);
		const sat: RoomsState['kind'][] = [];
		views.subscribe(({ view }) => {
			if (view.kind === 'table') sat.push(rooms.state.kind);
		});
		return { tap: (table: TableId) => tap(table), play, views, rooms, sat };
	}

	it('never opens the table with nothing on its way: a tap where home couldn’t come asks first', () => {
		const { tap, sat } = onThePage(REFUSED);
		tap('games');
		// The room on its way from the first frame, rather than words with no way on.
		expect(sat).toEqual(['finding']);
	});

	it('takes every way the same: a tap on the table, the 2D plaza’s button, and Play', () => {
		for (const way of ['tap', 'button', 'play'] as const) {
			const { tap, play, sat } = onThePage(ON_ITS_WAY);
			if (way === 'tap') tap('games');
			else if (way === 'button') play.sit('games');
			else play.press();
			expect(sat, way).toEqual(['finding']);
		}
	});

	it('takes a tap back to the plaza where home can’t come, for Friends to say why', async () => {
		const { tap, views, rooms } = onThePage(ON_ITS_WAY);
		tap('games');
		expect(views.state.view.kind).toBe('table');
		rooms.set(REFUSED);
		await settle();
		expect(views.state.view.kind).toBe('plaza');
	});

	it('opens no table on a tap before the player may play', () => {
		const { tap, views, sat } = onThePage({ kind: 'waiting' });
		tap('games');
		expect(views.state.view.kind).toBe('plaza');
		expect(sat).toEqual([]);
	});
});
