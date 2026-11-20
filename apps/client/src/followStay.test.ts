import type { RoomConnection, RoomConnectionState } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { followStay } from './followStay';
import type { RoomsState } from './rooms';

const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

/** A store the test moves along, as the rooms or a stay's connection. */
function store<T>(initial: T) {
	let state = initial;
	const runs = new Set<(state: T) => void>();
	return {
		subscribe(run: (state: T) => void) {
			runs.add(run);
			run(state);
			return () => {
				runs.delete(run);
			};
		},
		get state() {
			return state;
		},
		set(next: T) {
			state = next;
			for (const run of [...runs]) run(state);
		},
		/** How many follow it. */
		followers: () => runs.size,
	};
}

type Store<T> = ReturnType<typeof store<T>>;

/** A stay's connection, opening its room. */
const opening = () => store<RoomConnectionState>({ phase: 'connecting' });

/** Puts the player in a room, whose stay lives in `connection`. */
function enter(rooms: Store<RoomsState>, connection: Store<RoomConnectionState>): void {
	rooms.set({
		kind: 'room',
		room: ROOM,
		way: 'code',
		connection: connection as unknown as RoomConnection,
	});
}

const CONNECTING: RoomConnectionState = { phase: 'connecting' };
const LEFT: RoomConnectionState = { phase: 'out', exit: { why: 'left' } };

describe('followStay', () => {
	it('tells nothing in no room, then where each stay stands as it changes', () => {
		const rooms = store<RoomsState>({ kind: 'finding', way: 'mine' });
		const told: (RoomConnectionState | undefined)[] = [];
		followStay(rooms, (state) => told.push(state));
		const first = opening();
		enter(rooms, first);
		first.set(LEFT);
		rooms.set({ kind: 'finding', way: 'mine' });
		enter(rooms, opening());
		expect(told).toEqual([undefined, CONNECTING, LEFT, undefined, CONNECTING]);
		expect(first.followers()).toBe(0);
	});

	it('tells nothing more of a stay that ended as its connection told a change', () => {
		const rooms = store<RoomsState>({ kind: 'finding', way: 'mine' });
		const connection = opening();
		// The rooms end the stay first, as they do when the host takes the player out.
		connection.subscribe((state) => {
			if (state.phase === 'out') rooms.set({ kind: 'finding', way: 'mine', back: 'room.removed' });
		});
		enter(rooms, connection);
		const told: (RoomConnectionState | undefined)[] = [];
		followStay(rooms, (state) => told.push(state));
		connection.set({ phase: 'out', exit: { why: 'closed', reason: 'removed', code: 4010 } });
		expect(told).toEqual([CONNECTING, undefined]);
	});

	it('tells nothing once stopped', () => {
		const rooms = store<RoomsState>({ kind: 'finding', way: 'mine' });
		const connection = opening();
		enter(rooms, connection);
		const told: (RoomConnectionState | undefined)[] = [];
		const stop = followStay(rooms, (state) => told.push(state));
		stop();
		connection.set(LEFT);
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(told).toEqual([CONNECTING]);
		expect(connection.followers()).toBe(0);
		expect(rooms.followers()).toBe(0);
	});
});
