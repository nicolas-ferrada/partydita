import {
	UNAVAILABLE,
	type PreferenceStorage,
	type RoomConnection,
	type SessionState,
} from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { roomMemory } from './roomMemory';
import type { RoomsState } from './rooms';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const OTHER: RoomRef = { roomId: '7c1e'.repeat(16), code: 'ZQWD' };

/** A storage that keeps what it's told, by key. */
function storage(): PreferenceStorage & { readonly available: true } {
	const kept = new Map<string, string>();
	return {
		available: true,
		get: (key) => kept.get(key),
		set: (key, value) => {
			kept.set(key, value);
			return true;
		},
	};
}

/** The rooms, as the test sets them, starting where the page waits. */
function rooms() {
	let state: RoomsState = { kind: 'waiting' };
	const runs = new Set<(state: RoomsState) => void>();
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		set(next: RoomsState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

const inRoom = (room: RoomRef): RoomsState => ({
	kind: 'room',
	room,
	way: 'code',
	connection: {} as RoomConnection,
});

const signedIn = (id: string) => ({ state: { user: { id } } as SessionState });

describe('the room the player is in, kept', () => {
	it('is kept in the tab and on the device, with the player, once they’re in it', () => {
		const device = storage();
		const tab = storage();
		const memory = roomMemory(device, tab);
		const states = rooms();
		memory.follow(states, signedIn(LUNA));
		expect(memory.last()).toBeUndefined();
		states.set(inRoom(ROOM));
		expect(memory.last()).toEqual({ room: ROOM, player: LUNA });
		expect(roomMemory(device, storage()).last()).toEqual({ room: ROOM, player: LUNA });
		expect(roomMemory(storage(), tab).last()).toEqual({ room: ROOM, player: LUNA });
	});

	it('is the tab’s first, and the device’s in a tab that has none, as one a link opened', () => {
		const device = storage();
		const tab = storage();
		const states = rooms();
		roomMemory(device, tab).follow(states, signedIn(LUNA));
		states.set(inRoom(ROOM));
		// Another tab moves on to another room since.
		const elsewhere = rooms();
		roomMemory(device, storage()).follow(elsewhere, signedIn(LUNA));
		elsewhere.set(inRoom(OTHER));
		expect(roomMemory(device, tab).last()?.room).toEqual(ROOM);
		expect(roomMemory(device, storage()).last()?.room).toEqual(OTHER);
	});

	it('is forgotten in no room, and as a stay ends with the session, but not before the first', () => {
		const device = storage();
		const tab = storage();
		const memory = roomMemory(device, tab);
		const states = rooms();
		memory.follow(states, signedIn(LUNA));
		states.set(inRoom(ROOM));
		states.set({ kind: 'failed', failure: 'room.serversFull' });
		expect(memory.last()).toBeUndefined();
		states.set(inRoom(ROOM));
		states.set({ kind: 'waiting' });
		expect(memory.last()).toBeUndefined();
		// A page that waits for the player to sign in keeps what an earlier page kept.
		states.set(inRoom(ROOM));
		const next = rooms();
		const later = roomMemory(device, tab);
		later.follow(next, { state: null });
		expect(later.last()).toEqual({ room: ROOM, player: LUNA });
	});

	it('keeps whose stay it was, for another player’s never to be left', () => {
		const device = storage();
		const memory = roomMemory(device, storage());
		const states = rooms();
		memory.follow(states, signedIn(SOL));
		states.set(inRoom(OTHER));
		expect(memory.last()).toEqual({ room: OTHER, player: SOL });
	});

	it('reads nothing from what isn’t a room kept, and keeps nothing where it can’t', () => {
		const device = storage();
		for (const text of ['', 'KMRT', '{"roomId":1}', 'null', '{"roomId":"a","code":"B"}']) {
			device.set('room', text);
			expect(roomMemory(device, storage()).last()).toBeUndefined();
		}
		const memory = roomMemory(UNAVAILABLE, UNAVAILABLE);
		const states = rooms();
		memory.follow(states, signedIn(LUNA));
		states.set(inRoom(ROOM));
		expect(memory.last()).toBeUndefined();
	});
});
