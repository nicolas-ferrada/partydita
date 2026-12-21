import type { RoomConnection, RoomConnectionState } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { openFriendsWhenNeeded } from './friendsOpens';
import type { RoomsState } from './rooms';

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

/** Rooms the test moves, a stay the test drives, and how often Friends was opened. */
function setUp() {
	const rooms = store<RoomsState>({ kind: 'waiting' });
	const stay = store<RoomConnectionState>({ phase: 'connecting' });
	let opened = 0;
	openFriendsWhenNeeded(rooms, { setOpen: (open) => void (opened += open ? 1 : 0) });
	const enter = () =>
		rooms.set({
			kind: 'room',
			room: { roomId: 'r1', code: 'KMRT' },
			way: 'code',
			connection: stay as unknown as RoomConnection,
		});
	return { rooms, stay, enter, opened: () => opened };
}

const IN = { phase: 'in', room: {} } as unknown as RoomConnectionState;
const out = (exit: unknown) => ({ phase: 'out', exit }) as RoomConnectionState;

describe('openFriendsWhenNeeded', () => {
	it('opens where home couldn’t come, and as a stay in the Activity’s room ends without the player leaving', () => {
		const { rooms, opened } = setUp();
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(opened()).toBe(0);
		rooms.set({ kind: 'failed', failure: 'room.tooManyRooms' });
		expect(opened()).toBe(1);
		rooms.set({ kind: 'failed', failure: 'room.removed' });
		expect(opened()).toBe(2);
	});

	it('opens once home has the player it was taken to, saying why, and not on the way there', () => {
		const { rooms, stay, opened } = setUp();
		rooms.set({ kind: 'finding', way: 'mine', back: 'room.removed' });
		expect(opened()).toBe(0);
		const home = {
			kind: 'room',
			room: { roomId: 'r2', code: 'ZQWD' },
			way: 'mine',
			connection: stay as unknown as RoomConnection,
			back: 'room.removed',
		} as const;
		rooms.set(home);
		expect(opened()).toBe(1);
		// The same stay, as the room tells a change: not again.
		rooms.set({ ...home });
		stay.set(IN);
		expect(opened()).toBe(1);
	});

	it('stays shut as the player goes home of their own accord, as after Leave', () => {
		const { rooms, stay, opened } = setUp();
		rooms.set({ kind: 'finding', way: 'mine' });
		rooms.set({
			kind: 'room',
			room: { roomId: 'r2', code: 'ZQWD' },
			way: 'mine',
			connection: stay as unknown as RoomConnection,
		});
		stay.set(IN);
		expect(opened()).toBe(0);
	});

	it('opens at the door of a room where someone streams, once', () => {
		const { stay, enter, opened } = setUp();
		enter();
		expect(opened()).toBe(0);
		stay.set({ phase: 'door', streamers: ['Ana'] });
		stay.set({ phase: 'door', streamers: ['Ana', 'Caro'] });
		expect(opened()).toBe(1);
		stay.set(IN);
		stay.set(IN);
		expect(opened()).toBe(1);
	});

	it('closes as the account is suspended, whose screen says why instead of the room', () => {
		const rooms = store<RoomsState>({ kind: 'failed', failure: 'room.tooManyRooms' });
		const open: boolean[] = [];
		openFriendsWhenNeeded(rooms, { setOpen: (now) => void open.push(now) });
		rooms.set({ kind: 'suspended', ban: { until: null, reason: 'behavior' } });
		expect(open).toEqual([true, false]);
	});

	it('stays shut for a stay that goes on, stops, ends at the maintenance screen, or ends with the session', () => {
		const { stay, enter, opened } = setUp();
		enter();
		stay.set(IN);
		// The pause over the whole screen says why it stopped.
		stay.set(out({ why: 'closed', reason: 'replaced' }));
		stay.set({ phase: 'connecting' });
		stay.set(IN);
		stay.set({ phase: 'reconnecting', room: {} } as unknown as RoomConnectionState);
		stay.set(IN);
		stay.set(out({ why: 'failed', failure: { kind: 'maintenance' } }));
		stay.set({ phase: 'connecting' });
		stay.set(out({ why: 'signed_out' }));
		expect(opened()).toBe(0);
	});
});
