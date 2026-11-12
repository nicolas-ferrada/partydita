import type { RoomConnection, RoomConnectionState } from '@partydita/core';
import type { RoomRef } from '@partydita/protocol';
import type { TableId } from '@partydita/plaza';
import { describe, expect, it } from 'vitest';
import { createPlay } from './play';
import type { RoomsState } from './rooms';
import type { View } from './views';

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
	};
}

/** Lets the room's creation, and what follows it, settle. */
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe('createPlay', () => {
	it('sits the player at the table in a room, from anywhere in the plaza', () => {
		const { connection } = fakeConnection(IN);
		const { play, calls } = setUp({ kind: 'room', room: ROOM, way: 'code', connection });
		play.press();
		expect(calls).toEqual(['sit games']);
	});

	it('out of a room, creates one, and sits the player at its table once they are in', async () => {
		const stay = fakeConnection();
		const { play, calls } = setUp({ kind: 'none' }, () => ({
			kind: 'room',
			room: ROOM,
			way: 'create',
			connection: stay.connection,
		}));
		play.press();
		expect(calls).toEqual(['create']);
		await settle();
		// Still getting in.
		expect(calls).toEqual(['create']);
		expect(stay.following()).toBe(1);
		stay.set(IN);
		expect(calls).toEqual(['create', 'sit games']);
		await settle();
		// Once only: it no longer follows the stay.
		expect(stay.following()).toBe(0);
	});

	it('sits the player at once where the room it created lets them in as it answers', async () => {
		const stay = fakeConnection(IN);
		const { play, calls } = setUp({ kind: 'none' }, () => ({
			kind: 'room',
			room: ROOM,
			way: 'create',
			connection: stay.connection,
		}));
		play.press();
		await settle();
		expect(calls).toEqual(['create', 'sit games']);
		expect(stay.following()).toBe(0);
	});

	it('never sits the player at a door, out of the room, or where a way in failed', async () => {
		for (const end of [
			{ phase: 'door', streamers: ['Ana'] },
			{ phase: 'out', exit: { why: 'gone' } },
		] as RoomConnectionState[]) {
			const stay = fakeConnection();
			const { play, calls } = setUp({ kind: 'none' }, () => ({
				kind: 'room',
				room: ROOM,
				way: 'create',
				connection: stay.connection,
			}));
			play.press();
			await settle();
			stay.set(end);
			stay.set(IN);
			await settle();
			expect(calls, end.phase).toEqual(['create']);
			expect(stay.following()).toBe(0);
		}
		const failed = setUp({ kind: 'none' }, () => ({ kind: 'none', failure: 'room.tooManyRooms' }));
		failed.play.press();
		await settle();
		expect(failed.calls).toEqual(['create']);
	});

	it('sits nobody whom something covers meanwhile, as the table does', async () => {
		const stay = fakeConnection();
		const { play, calls, cover } = setUp({ kind: 'none' }, () => ({
			kind: 'room',
			room: ROOM,
			way: 'create',
			connection: stay.connection,
		}));
		play.press();
		await settle();
		cover(true);
		stay.set(IN);
		expect(calls).toEqual(['create']);
	});

	it('does nothing at a table, under a cover, before the player may play, or on the way in', () => {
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

	it('creates one room for presses while it is on its way', async () => {
		const stay = fakeConnection();
		const { play, calls } = setUp({ kind: 'none' }, () => ({
			kind: 'room',
			room: ROOM,
			way: 'create',
			connection: stay.connection,
		}));
		play.press();
		play.press();
		await settle();
		stay.set(IN);
		expect(calls).toEqual(['create', 'sit games']);
	});
});
