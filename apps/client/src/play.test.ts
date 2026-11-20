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

/** Play over rooms and views the test drives, and what it asked of them. */
function setUp(rooms: RoomsState, create: () => RoomsState = () => rooms) {
	const calls: string[] = [];
	let state = rooms;
	let view: View = { kind: 'plaza' };
	let covered = false;
	const play = createPlay({
		rooms: {
			get state() {
				return state;
			},
			create: async () => {
				calls.push('create');
				if (state.kind !== 'none') return;
				state = { kind: 'finding', way: 'create' };
				await Promise.resolve();
				state = create();
			},
		},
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
		calls,
		cover: (on: boolean) => void (covered = on),
		atTable: () =>
			void (view = { kind: 'table', table: 'games', plazaHidden: false, audience: false }),
		backToPlaza: () => void (view = { kind: 'plaza' }),
		view: () => view.kind,
	};
}

/** A room Play's creation answers with, whose stay `stay` drives. */
const created = (stay: ReturnType<typeof fakeConnection>) => (): RoomsState => ({
	kind: 'room',
	room: ROOM,
	way: 'create',
	connection: stay.connection,
});

/** Lets the room's creation, and what follows it, settle. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe('createPlay', () => {
	it('sits the player at the table in a room, from anywhere in the plaza', () => {
		const { connection } = fakeConnection(IN);
		const { play, calls } = setUp({ kind: 'room', room: ROOM, way: 'code', connection });
		play.press();
		expect(calls).toEqual(['sit games']);
	});

	it('out of a room, sits the player at once, as the room it creates is on its way', async () => {
		const stay = fakeConnection();
		const { play, calls, view } = setUp({ kind: 'none' }, created(stay));
		play.press();
		// In the same press, the request first: the table's panel says the room is on its way.
		expect(calls).toEqual(['create', 'sit games']);
		await settle();
		// Still getting in, at the table.
		expect(view()).toBe('table');
		expect(stay.following()).toBe(1);
		stay.set(IN);
		await settle();
		// In: the table's panel shows the game choice, and nothing else happens.
		expect(calls).toEqual(['create', 'sit games']);
		expect(view()).toBe('table');
		expect(stay.following()).toBe(0);
	});

	it('keeps the player at the table where the room it created lets them in as it answers', async () => {
		const stay = fakeConnection(IN);
		const { play, calls, view } = setUp({ kind: 'none' }, created(stay));
		play.press();
		await settle();
		expect(calls).toEqual(['create', 'sit games']);
		expect(view()).toBe('table');
		expect(stay.following()).toBe(0);
	});

	it('takes the player back to the plaza where the creation fails, for Friends to say why', async () => {
		for (const end of [
			{ kind: 'none', failure: 'room.tooManyRooms' },
			// The server's maintenance, whose screen says so.
			{ kind: 'none' },
			// The session ended meanwhile.
			{ kind: 'waiting' },
		] as RoomsState[]) {
			const { play, calls, view } = setUp({ kind: 'none' }, () => end);
			play.press();
			expect(view()).toBe('table');
			await settle();
			expect(calls, end.kind).toEqual(['create', 'sit games', 'back']);
			expect(view()).toBe('plaza');
		}
	});

	it('takes the player back to the plaza at a door, or out of the room it created', async () => {
		for (const end of [
			{ phase: 'door', streamers: ['Ana'] },
			{ phase: 'out', exit: { why: 'gone' } },
		] as RoomConnectionState[]) {
			const stay = fakeConnection();
			const { play, calls, view } = setUp({ kind: 'none' }, created(stay));
			play.press();
			await settle();
			stay.set(end);
			stay.set(IN);
			await settle();
			expect(calls, end.phase).toEqual(['create', 'sit games', 'back']);
			expect(view()).toBe('plaza');
			expect(stay.following()).toBe(0);
		}
	});

	it('leaves a player who went back meanwhile in the plaza, whatever the room comes to', async () => {
		const stay = fakeConnection();
		const inTime = setUp({ kind: 'none' }, created(stay));
		inTime.play.press();
		inTime.backToPlaza();
		await settle();
		stay.set(IN);
		expect(inTime.calls).toEqual(['create', 'sit games']);
		expect(inTime.view()).toBe('plaza');
		const failed = setUp({ kind: 'none' }, () => ({ kind: 'none', failure: 'room.serversFull' }));
		failed.play.press();
		failed.backToPlaza();
		await settle();
		expect(failed.calls).toEqual(['create', 'sit games']);
	});

	it('sits the player at a table the same way, out of a room in the room it creates', async () => {
		const stay = fakeConnection();
		const { play, calls, view } = setUp({ kind: 'none' }, created(stay));
		play.sit('games');
		expect(calls).toEqual(['create', 'sit games']);
		await settle();
		stay.set(IN);
		await settle();
		expect(calls).toEqual(['create', 'sit games']);
		expect(view()).toBe('table');
	});

	it('sits the player again while the room it creates is on its way, and creates it once', async () => {
		const stay = fakeConnection();
		const { play, calls, backToPlaza } = setUp({ kind: 'none' }, created(stay));
		play.press();
		// At the table already: nothing.
		play.press();
		backToPlaza();
		play.press();
		expect(calls).toEqual(['create', 'sit games', 'sit games']);
		await settle();
		stay.set(IN);
		expect(calls).toEqual(['create', 'sit games', 'sit games']);
	});

	it('does nothing at a table, under a cover, before the player may play, or on another way in', () => {
		const { connection } = fakeConnection(IN);
		const inRoom = setUp({ kind: 'room', room: ROOM, way: 'code', connection });
		inRoom.atTable();
		inRoom.play.press();
		inRoom.backToPlaza();
		inRoom.cover(true);
		inRoom.play.press();
		expect(inRoom.calls).toEqual([]);
		for (const rooms of [
			{ kind: 'waiting' },
			{ kind: 'finding', way: 'code', code: 'KMRT' },
			// "Create a room", from Friends: its own failure is Friends' to say.
			{ kind: 'finding', way: 'create' },
		] as RoomsState[]) {
			const { play, calls } = setUp(rooms);
			play.press();
			expect(calls).toEqual([]);
		}
		const covered = setUp({ kind: 'none' });
		covered.cover(true);
		covered.play.press();
		expect(covered.calls).toEqual([]);
	});
});

describe('every way to the table out of a room', () => {
	/**
	 * Play over the views as the page has them, driving a plaza whose table the test taps, and rooms
	 * whose creation answers with `created`. Each time the player sits, what the rooms hold then: what
	 * the table's panel draws on its first frame.
	 */
	function onThePage(start: RoomsState, created: () => RoomsState) {
		let state = start;
		const rooms = {
			get state() {
				return state;
			},
			create: async () => {
				if (state.kind !== 'none') return;
				state = { kind: 'finding', way: 'create' };
				await Promise.resolve();
				state = created();
			},
		};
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
		return { tap: (table: TableId) => tap(table), play, views, sat };
	}

	it('never opens the table with nothing on its way: a tap on it creates the room first', async () => {
		const stay = fakeConnection();
		const { tap, views, sat } = onThePage({ kind: 'none' }, created(stay));
		tap('games');
		// The room on its way from the first frame, rather than words with no way on.
		expect(sat).toEqual(['finding']);
		await settle();
		stay.set(IN);
		await settle();
		expect(views.state.view.kind).toBe('table');
		expect(sat).toEqual(['finding']);
	});

	it('takes every way the same: a tap on the table, the 2D plaza’s button, and Play', () => {
		for (const way of ['tap', 'button', 'play'] as const) {
			const { tap, play, sat } = onThePage({ kind: 'none' }, created(fakeConnection()));
			if (way === 'tap') tap('games');
			else if (way === 'button') play.sit('games');
			else play.press();
			expect(sat, way).toEqual(['finding']);
		}
	});

	it('takes a tap back to the plaza where the creation fails, for Friends to say why', async () => {
		const { tap, views } = onThePage({ kind: 'none' }, () => ({
			kind: 'none',
			failure: 'room.tooManyRooms',
		}));
		tap('games');
		expect(views.state.view.kind).toBe('table');
		await settle();
		expect(views.state.view.kind).toBe('plaza');
	});

	it('opens no table on a tap before the player may play, nor while another way in is on its way', () => {
		for (const start of [
			{ kind: 'waiting' },
			{ kind: 'finding', way: 'code', code: 'KMRT' },
		] as RoomsState[]) {
			const { tap, views, sat } = onThePage(start, () => start);
			tap('games');
			expect(views.state.view.kind, start.kind).toBe('plaza');
			expect(sat).toEqual([]);
		}
	});
});
