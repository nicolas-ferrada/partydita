import type { RoomConnection, RoomConnectionState, RoomExit, RoomSnapshot } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { keepLastRoom } from './lastRoom';
import { followRoomPause, holdsRoom, pauseExit, stopOf } from './roomPause';
import type { Rooms, RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const ANA = 'p-ana';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

/** Luna's room, with Ana here too where `withAna`, public where `open`. */
function snapshot({ withAna = false, open = false } = {}): RoomSnapshot {
	const player = (id: string) => ({
		id,
		name: id,
		role: 'player' as const,
		platform: 'web',
		avatar: null,
		character: null,
		level: 1,
	});
	return {
		you: LUNA,
		seq: 1,
		view: {
			id: ROOM.roomId,
			code: ROOM.code,
			seq: 1,
			step: 0,
			hostId: LUNA,
			players: withAna ? [player(LUNA), player(ANA)] : [player(LUNA)],
			contentLocale: 'en',
			selectedGame: null,
			game: null,
			lastResult: null,
			session: { played: 0, since: null, awardsFrom: 5 },
			audience: {
				top: [],
				last: null,
				invite: null,
				first: false,
				count: 0,
				hands: [],
				seats: 0,
				hostPicks: false,
			},
			...(open ? { public: true as const } : {}),
		},
		private: null,
		online: withAna ? [LUNA, ANA] : [LUNA],
	};
}

const out = (exit: RoomExit): RoomConnectionState => ({ phase: 'out', exit });
const REPLACED = out({ why: 'closed', reason: 'replaced', code: 4009 });
const LOST = out({ why: 'closed', reason: 'nobody_knows' });
const LEFT = out({ why: 'left' });
const MAINTENANCE = out({ why: 'failed', failure: { kind: 'maintenance' } });

describe('stopOf', () => {
	it('says why a stay that won’t open its room again by itself stopped', () => {
		expect(stopOf(REPLACED)).toEqual({
			kind: 'stopped',
			title: 'room.replaced',
			text: 'room.pausedHere',
			again: 'room.playHere',
		});
		expect(stopOf(out({ why: 'closed', reason: 'servers_full', code: 4003 }))).toEqual({
			kind: 'stopped',
			text: 'room.serversFull',
			again: 'failure.retry',
		});
		expect(stopOf(LOST)).toEqual({ kind: 'stopped', text: 'room.lost', again: 'failure.retry' });
	});

	it('gives a heading to the stay another device took over, and to no other', () => {
		const reasons = ['too_many_connections', 'servers_full', 'live_timeout', 'nobody_knows'];
		for (const reason of reasons) {
			expect(stopOf(out({ why: 'closed', reason }))).not.toHaveProperty('title');
		}
		expect(
			stopOf(
				out({ why: 'failed', failure: { kind: 'note', text: 'failure.offline', retry: true } }),
			),
		).toEqual({ kind: 'stopped', text: 'failure.offline', again: 'failure.retry' });
	});

	it('says nothing of a stay that goes on, goes home, meets the maintenance or the sign-out', () => {
		expect(stopOf({ phase: 'connecting' })).toBeUndefined();
		expect(stopOf({ phase: 'in', room: snapshot() })).toBeUndefined();
		expect(stopOf(LEFT)).toBeUndefined();
		expect(stopOf(out({ why: 'closed', reason: 'removed', code: 4010 }))).toBeUndefined();
		expect(stopOf(MAINTENANCE)).toBeUndefined();
		expect(stopOf(out({ why: 'signed_out' }))).toBeUndefined();
	});
});

describe('holdsRoom', () => {
	it('keeps the room while the stay is stopped, or opens it again from there', () => {
		expect(holdsRoom(REPLACED)).toBe(true);
		expect(holdsRoom({ phase: 'connecting' })).toBe(true);
	});

	it('keeps none at the door, nor once the stay is over for good', () => {
		expect(holdsRoom({ phase: 'door', streamers: ['Ana'] })).toBe(false);
		expect(holdsRoom(LEFT)).toBe(false);
		expect(holdsRoom(MAINTENANCE)).toBe(false);
	});
});

describe('pauseExit', () => {
	it('goes home where leaving goes anywhere new: a public room, or another room with people', () => {
		expect(pauseExit({ way: 'public' }, snapshot({ open: true }), false)).toBe('home');
		expect(pauseExit({ way: 'code' }, snapshot({ withAna: true }), false)).toBe('home');
		expect(pauseExit({ way: 'code', homeElsewhere: true }, snapshot(), true)).toBe('home');
	});

	it('closes the app where leaving would land in this same room and the platform can', () => {
		expect(pauseExit({ way: 'activity' }, snapshot({ withAna: true }), true)).toBe('close');
		expect(pauseExit({ way: 'mine' }, snapshot(), true)).toBe('close');
	});

	it('offers no "Leave" where leaving would land in this same room and the app can’t close', () => {
		expect(pauseExit({ way: 'mine' }, snapshot(), false)).toBeUndefined();
		expect(pauseExit({ way: 'code' }, undefined, false)).toBeUndefined();
	});
});

/** A store of `T` the test sets. */
function store<T>(start: T) {
	let value = start;
	const runs = new Set<(value: T) => void>();
	return {
		subscribe(run: (value: T) => void) {
			runs.add(run);
			run(value);
			return () => void runs.delete(run);
		},
		get state() {
			return value;
		},
		set(next: T) {
			value = next;
			for (const run of [...runs]) run(value);
		},
	};
}

/** A stay the test drives, which counts its presses. */
function fakeStay() {
	const stay = store<RoomConnectionState>({ phase: 'connecting' });
	let retried = 0;
	let left = 0;
	const connection = {
		subscribe: stay.subscribe,
		get state() {
			return stay.state;
		},
		retry() {
			retried += 1;
			stay.set({ phase: 'connecting' });
		},
		leave() {
			left += 1;
		},
	} as unknown as RoomConnection;
	return { stay, connection, retried: () => retried, left: () => left };
}

/** Rooms with Luna in her room, `way` in, the pause following them. */
function setUp({ way = 'code', closes = false } = {}) {
	const first = fakeStay();
	const rooms = store<RoomsState>({
		kind: 'room',
		room: ROOM,
		way: way as 'code',
		connection: first.connection,
	});
	let homeward = 0;
	let closed = 0;
	const lastRoom = keepLastRoom(rooms);
	const withLeave: Pick<Rooms, 'subscribe' | 'state' | 'leave'> = {
		subscribe: rooms.subscribe,
		get state() {
			return rooms.state;
		},
		leave: () => void (homeward += 1),
	};
	const pause = followRoomPause({
		rooms: withLeave,
		lastRoom,
		close: closes ? () => void (closed += 1) : undefined,
	});
	return { rooms, first, pause, homeward: () => homeward, closed: () => closed };
}

describe('followRoomPause', () => {
	it('pauses a stay that stopped, over the room as it last was', () => {
		const { first, pause } = setUp();
		expect(pause.state).toBeNull();
		const room = snapshot({ withAna: true });
		first.stay.set({ phase: 'in', room });
		expect(pause.state).toBeNull();
		first.stay.set(REPLACED);
		expect(pause.state).toEqual({
			stop: {
				kind: 'stopped',
				title: 'room.replaced',
				text: 'room.pausedHere',
				again: 'room.playHere',
			},
			trying: false,
			room,
			exit: 'home',
		});
	});

	it('pauses one that stopped before the room ever came, with nothing behind it', () => {
		const { first, pause } = setUp();
		first.stay.set(out({ why: 'closed', reason: 'servers_full', code: 4003 }));
		expect(pause.state).toMatchObject({ trying: false, room: undefined, exit: undefined });
	});

	it('stays, busy, while its press opens the room again, and goes once the room is back', () => {
		const { first, pause } = setUp();
		first.stay.set({ phase: 'in', room: snapshot() });
		first.stay.set(REPLACED);
		pause.again();
		expect(first.retried()).toBe(1);
		expect(pause.state).toMatchObject({ trying: true, stop: { again: 'room.playHere' } });
		// A press while it tries does nothing more.
		pause.again();
		expect(first.retried()).toBe(1);
		first.stay.set({ phase: 'in', room: snapshot() });
		expect(pause.state).toBeNull();
	});

	it('says why again where the room stops again, ready for another press', () => {
		const { first, pause } = setUp();
		first.stay.set(REPLACED);
		pause.again();
		first.stay.set(out({ why: 'closed', reason: 'too_many_connections', code: 4003 }));
		expect(pause.state).toMatchObject({ trying: false, stop: { text: 'room.noPlace' } });
		pause.again();
		expect(first.retried()).toBe(2);
	});

	it('opens nothing by itself, and nothing while there’s no pause', () => {
		const { first, pause } = setUp();
		pause.again();
		first.stay.set({ phase: 'in', room: snapshot() });
		pause.again();
		first.stay.set(REPLACED);
		expect(first.retried()).toBe(0);
	});

	it('pauses nothing for a stay that goes home, meets the maintenance or opens the first time', () => {
		const { first, pause } = setUp();
		first.stay.set({ phase: 'in', room: snapshot() });
		first.stay.set(LEFT);
		expect(pause.state).toBeNull();
		first.stay.set(MAINTENANCE);
		expect(pause.state).toBeNull();
		first.stay.set({ phase: 'connecting' });
		expect(pause.state).toBeNull();
	});

	it('goes as the player is in another stay, or in no room, even while it tried', () => {
		const { rooms, first, pause } = setUp();
		first.stay.set(REPLACED);
		pause.again();
		const next = fakeStay();
		rooms.set({ kind: 'room', room: ROOM, way: 'mine', connection: next.connection });
		expect(pause.state).toBeNull();
		next.stay.set(REPLACED);
		expect(pause.state).not.toBeNull();
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(pause.state).toBeNull();
	});

	it('leaves for home where that’s another room, telling the room nothing', () => {
		const { first, pause, homeward, closed } = setUp({ closes: true });
		first.stay.set({ phase: 'in', room: snapshot({ open: true }) });
		first.stay.set(REPLACED);
		pause.leave();
		expect(homeward()).toBe(1);
		expect(closed()).toBe(0);
		expect(first.left()).toBe(0);
		expect(first.retried()).toBe(0);
	});

	it('closes the app where home is this room and the platform can', () => {
		const { first, pause, homeward, closed } = setUp({ way: 'activity', closes: true });
		first.stay.set({ phase: 'in', room: snapshot({ withAna: true }) });
		first.stay.set(REPLACED);
		expect(pause.state?.exit).toBe('close');
		pause.leave();
		expect(closed()).toBe(1);
		expect(homeward()).toBe(0);
		expect(first.retried()).toBe(0);
	});

	it('has no "Leave" where home is this room and the app can’t close, and does nothing', () => {
		const { first, pause, homeward } = setUp({ way: 'mine' });
		first.stay.set({ phase: 'in', room: snapshot() });
		first.stay.set(REPLACED);
		expect(pause.state?.exit).toBeUndefined();
		pause.leave();
		expect(homeward()).toBe(0);
		expect(first.retried()).toBe(0);
	});
});
