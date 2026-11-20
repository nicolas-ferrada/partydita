import type { RoomConnection, RoomConnectionState } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import type { Plaza, TableId } from '@partydita/plaza';
import { describe, expect, it } from 'vitest';
import { createPlay } from './play';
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
	});
	return {
		play,
		rooms,
		calls,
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

describe('every way to the table', () => {
	/**
	 * Play over the views as the page has them, driving a plaza whose table the test taps, and rooms
	 * that stand at `start`. Each time the player sits, what the rooms hold then: what the table's
	 * panel draws on its first frame.
	 */
	function onThePage(start: RoomsState) {
		const rooms = fakeRooms(start);
		const views = createViews(() => false);
		const play = createPlay({ rooms, views, table: 'games', covered: () => false });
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
