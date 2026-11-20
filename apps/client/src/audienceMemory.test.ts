import {
	UNAVAILABLE,
	type Platform,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { audienceMemory } from './audienceMemory';
import type { RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const OTHER: RoomRef = { roomId: '7c1e'.repeat(16), code: 'ZQWD' };

/** The room at `seq`, with the player in its audience where `audience` says, else a member. */
function snapshot(seq: number, audience = false): RoomSnapshot {
	const view: RoomView = {
		id: ROOM.roomId,
		code: ROOM.code,
		seq,
		step: 0,
		hostId: 'p-c71d2a90',
		players: [],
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
			count: 1,
			hands: [],
			seats: 0,
			hostPicks: false,
		},
	};
	return {
		you: LUNA,
		seq,
		view,
		private: null,
		online: [],
		...(audience ? { audience: { points: 40 } } : {}),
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

/** The device's storage, as a map of what it keeps. */
function device() {
	const kept = new Map<string, string>();
	const storage: Platform['storage'] = {
		available: true,
		get: (key) => kept.get(key),
		set(key, value) {
			kept.set(key, value);
			return true;
		},
	};
	return { kept, storage };
}

/** A page on `storage`, following its rooms, in the player's stay in ROOM once it has one. */
function page(storage: Platform['storage'], initial: RoomsState = { kind: 'waiting' }) {
	const rooms = store<RoomsState>(initial);
	const memory = audienceMemory(storage);
	memory.follow(rooms);
	const { stay, connection } = opening();
	return { rooms, memory, stay, enter: () => rooms.set(inRoom(connection)) };
}

/** A page whose stay in ROOM a `welcome` put in the audience. */
function inAudience(storage: Platform['storage']) {
	const opened = page(storage);
	opened.enter();
	opened.stay.set({ phase: 'in', room: snapshot(1, true) });
	return opened;
}

describe('audienceMemory', () => {
	it('keeps the room’s id alone once a welcome puts the player in its audience, for the page after a reload', () => {
		const { kept, storage } = device();
		const { memory } = inAudience(storage);
		expect([...kept.values()]).toEqual([ROOM.roomId]);
		expect(memory.wasIn(ROOM.roomId)).toBe(true);
		// The page loads again, on the same device.
		const reloaded = audienceMemory(storage);
		expect(reloaded.wasIn(ROOM.roomId)).toBe(true);
		expect(reloaded.wasIn(OTHER.roomId)).toBe(false);
		expect(reloaded.wasIn('')).toBe(false);
	});

	it('keeps it while the room opens again, and while the stay is over with a way back, as "Play here"', () => {
		const { storage } = device();
		const { memory, stay } = inAudience(storage);
		stay.set({ phase: 'reconnecting', room: snapshot(1, true) });
		stay.set({ phase: 'out', exit: { why: 'closed', reason: 'replaced', code: 4009 } });
		expect(memory.wasIn(ROOM.roomId)).toBe(true);
		stay.set({ phase: 'connecting' });
		expect(memory.wasIn(ROOM.roomId)).toBe(true);
	});

	it('forgets it once a welcome seats the player, and keeps it again once one puts them back', () => {
		const { storage } = device();
		const { memory, stay } = inAudience(storage);
		stay.set({ phase: 'in', room: snapshot(2) });
		expect(memory.wasIn(ROOM.roomId)).toBe(false);
		stay.set({ phase: 'in', room: snapshot(3, true) });
		expect(memory.wasIn(ROOM.roomId)).toBe(true);
	});

	it('forgets it once the stay is over: the player left, the room took them out, or the session ended', () => {
		for (const after of [{ kind: 'finding', way: 'mine' }, { kind: 'waiting' }] as const) {
			const { storage } = device();
			const { memory, rooms } = inAudience(storage);
			rooms.set(after);
			expect(memory.wasIn(ROOM.roomId), after.kind).toBe(false);
			expect(audienceMemory(storage).wasIn(ROOM.roomId), after.kind).toBe(false);
		}
	});

	it('keeps it while a reloaded page finds its way back, and forgets it where the page finds no room', () => {
		const { storage } = device();
		inAudience(storage);
		const reloaded = page(storage, { kind: 'waiting', code: ROOM.code });
		reloaded.rooms.set({ kind: 'finding', way: 'code', code: ROOM.code });
		expect(reloaded.memory.wasIn(ROOM.roomId)).toBe(true);
		reloaded.rooms.set({ kind: 'failed', failure: 'room.serversFull' });
		expect(reloaded.memory.wasIn(ROOM.roomId)).toBe(false);
	});

	it('forgets it on a page opened with no room to go back to', () => {
		const { storage } = device();
		inAudience(storage);
		const { memory } = page(storage, { kind: 'failed', failure: 'room.serversFull' });
		expect(memory.wasIn(ROOM.roomId)).toBe(false);
	});

	it('writes nothing for a member’s stay, nor until there’s something to forget', () => {
		const { kept, storage } = device();
		const { rooms, stay, enter } = page(storage);
		rooms.set({ kind: 'finding', way: 'mine' });
		enter();
		stay.set({ phase: 'in', room: snapshot(1) });
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(kept.size).toBe(0);
	});

	it('keeps nothing where the device can’t', () => {
		const { memory, stay, enter } = page(UNAVAILABLE);
		enter();
		stay.set({ phase: 'in', room: snapshot(1, true) });
		expect(memory.wasIn(ROOM.roomId)).toBe(false);
	});
});
