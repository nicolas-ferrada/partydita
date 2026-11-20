import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { keepLastRoom } from './lastRoom';
import type { RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

/** The room at `seq`. */
function snapshot(seq: number): RoomSnapshot {
	return {
		you: LUNA,
		seq,
		view: {
			id: ROOM.roomId,
			code: ROOM.code,
			seq,
			step: 0,
			hostId: LUNA,
			players: [
				{
					id: LUNA,
					name: 'Luna',
					role: 'player',
					platform: 'web',
					avatar: null,
					character: null,
					level: 1,
				},
			],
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
		},
		private: null,
		online: [LUNA],
	};
}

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
		set(next: T) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** A stay that opens its room, as a store, and the connection the rooms hold it as. */
function opening() {
	const stay = store<RoomConnectionState>({ phase: 'connecting' });
	return { stay, connection: stay as unknown as RoomConnection };
}

const inRoom = (connection: RoomConnection): RoomsState => ({
	kind: 'room',
	room: ROOM,
	way: 'code',
	connection,
});

describe('keepLastRoom', () => {
	it('keeps the room as the stay last had it, once it’s over and while it opens again', () => {
		const rooms = store<RoomsState>({ kind: 'finding', way: 'mine' });
		const last = keepLastRoom(rooms);
		const { stay, connection } = opening();
		rooms.set(inRoom(connection));
		expect(last.of(connection)).toBeUndefined();
		stay.set({ phase: 'in', room: snapshot(1) });
		stay.set({ phase: 'reconnecting', room: snapshot(2) });
		stay.set({ phase: 'out', exit: { why: 'closed', reason: 'replaced', code: 4009 } });
		expect(last.of(connection)).toEqual(snapshot(2));
		stay.set({ phase: 'connecting' });
		expect(last.of(connection)).toEqual(snapshot(2));
		stay.set({ phase: 'in', room: snapshot(5) });
		expect(last.of(connection)).toEqual(snapshot(5));
	});

	it('has nothing for a new stay, whatever the one before had', () => {
		const rooms = store<RoomsState>({ kind: 'finding', way: 'mine' });
		const last = keepLastRoom(rooms);
		const first = opening();
		rooms.set(inRoom(first.connection));
		first.stay.set({ phase: 'in', room: snapshot(1) });
		rooms.set({ kind: 'finding', way: 'mine' });
		const second = opening();
		rooms.set(inRoom(second.connection));
		expect(last.of(second.connection)).toBeUndefined();
		// A stay no longer followed keeps no new room.
		first.stay.set({ phase: 'in', room: snapshot(9) });
		expect(last.of(first.connection)).toEqual(snapshot(1));
	});
});
