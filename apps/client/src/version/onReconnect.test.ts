import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import type { RoomsState } from '../rooms';
import { checkVersionOnReconnect } from './onReconnect';

const LUNA = 'p-5b0f3c2e';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

const SNAPSHOT: RoomSnapshot = {
	you: LUNA,
	seq: 1,
	view: {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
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

const IN: RoomConnectionState = { phase: 'in', room: SNAPSHOT };
const RECONNECTING: RoomConnectionState = { phase: 'reconnecting', room: SNAPSHOT };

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

/** A player in a room, and the version watch's checks. */
function setUp() {
	const stay = store<RoomConnectionState>(IN);
	const connection = stay as unknown as RoomConnection;
	const rooms = store<RoomsState>({ kind: 'room', room: ROOM, way: 'code', connection });
	const check = vi.fn();
	checkVersionOnReconnect(rooms, { check });
	return { stay, rooms, check };
}

describe('checkVersionOnReconnect', () => {
	it('asks the version watch for a check as the room starts reconnecting', () => {
		const { stay, check } = setUp();
		expect(check).not.toHaveBeenCalled();
		stay.set(RECONNECTING);
		expect(check).toHaveBeenCalledTimes(1);
	});

	it('asks once per reconnect, however long it takes', () => {
		const { stay, check } = setUp();
		stay.set(RECONNECTING);
		stay.set({ ...RECONNECTING });
		expect(check).toHaveBeenCalledTimes(1);
		stay.set(IN);
		stay.set(RECONNECTING);
		expect(check).toHaveBeenCalledTimes(2);
	});

	it('asks nothing while the room opens for the first time, or once the stay is over', () => {
		const { stay, rooms, check } = setUp();
		stay.set({ phase: 'connecting' });
		stay.set({ phase: 'out', exit: { why: 'closed', reason: 'replaced', code: 4009 } });
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(check).not.toHaveBeenCalled();
	});
});
