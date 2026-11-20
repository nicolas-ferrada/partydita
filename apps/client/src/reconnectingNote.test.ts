import {
	createRoomConnection,
	type OpenSocket,
	type RoomConnection,
	type RoomSession,
	type Timers,
} from '@partydita/core';
import { RECONNECT_BACKOFF, type RoomRef, type Welcome } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createReconnectingNote, RECONNECTING_GRACE_MS } from './reconnectingNote';
import type { RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };

const WELCOME: Welcome = {
	t: 'welcome',
	you: LUNA,
	seq: 1,
	serverTime: Date.UTC(2026, 10, 8, 12),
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

/** Timers that run only when the test moves the time on, each at the time it's due. */
function fakeClock() {
	let now = 0;
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: now + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	return {
		timers,
		now: () => now,
		advance(ms: number) {
			const until = now + ms;
			for (;;) {
				const found = [...due]
					.filter(([, timer]) => timer.at <= until)
					.sort(([, a], [, b]) => a.at - b.at)[0];
				if (!found) break;
				due.delete(found[0]);
				now = found[1].at;
				found[1].run();
			}
			now = until;
		},
	};
}

/** Lets the calls on their way settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * A player in a room, whose stay's connection opens its sockets with a ticket the session always
 * gets, and what the note says as it changes.
 */
async function setUp() {
	const clock = fakeClock();
	const sockets: {
		open(): void;
		receive(message: object): void;
		close(code: number, reason?: string): void;
	}[] = [];
	const openSocket: OpenSocket = (_path, events) => {
		sockets.push({
			open: () => events.open(),
			receive: (message) => events.message(JSON.stringify(message)),
			close: (code, reason = '') => events.close(code, reason),
		});
		return { send: () => {}, close: () => {} };
	};
	const session = {
		state: null,
		renewBeforeTicket: () => Promise.resolve(true),
		send: () => Promise.resolve({ ticket: 'tkt' }),
	} as unknown as RoomSession;
	const connection: RoomConnection = createRoomConnection({
		room: ROOM,
		session,
		platform: 'web',
		openSocket,
		timers: clock.timers,
		now: clock.now,
		random: () => 0,
	});
	let state: RoomsState = { kind: 'room', room: ROOM, way: 'code', connection };
	const runs = new Set<(state: RoomsState) => void>();
	const rooms = {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => {
				runs.delete(run);
			};
		},
		set(next: RoomsState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
	const note = createReconnectingNote({ rooms, timers: clock.timers });
	const told: boolean[] = [];
	note.subscribe((shown) => told.push(shown));
	const last = () => {
		const socket = sockets.at(-1);
		if (!socket) throw new Error('No socket was opened');
		return socket;
	};
	/** The last socket opens, and the room welcomes it. */
	const welcome = () => {
		last().open();
		last().receive(WELCOME);
	};
	await settle();
	welcome();
	expect(connection.state.phase).toBe('in');
	return {
		clock,
		connection,
		rooms,
		note,
		told,
		last,
		welcome,
		/** Moves the time on, and lets what that sets off settle. */
		async advance(ms: number) {
			clock.advance(ms);
			await settle();
		},
	};
}

describe('createReconnectingNote', () => {
	it('shows nothing for a reconnect within the grace', async () => {
		const { connection, last, welcome, advance, told } = await setUp();
		last().close(1006);
		expect(connection.state.phase).toBe('reconnecting');
		await advance(RECONNECT_BACKOFF.firstMs);
		welcome();
		expect(connection.state.phase).toBe('in');
		await advance(RECONNECTING_GRACE_MS * 2);
		expect(told).toEqual([false]);
	});

	it('shows once the reconnect takes longer than the grace, until the next welcome', async () => {
		const { connection, note, last, welcome, advance, told } = await setUp();
		last().close(1006);
		await advance(RECONNECTING_GRACE_MS - 1);
		expect(connection.state.phase).toBe('reconnecting');
		expect(note.shown).toBe(false);
		await advance(1);
		expect(note.shown).toBe(true);
		// Tries that fail meanwhile leave it showing.
		last().close(1006);
		await advance(RECONNECT_BACKOFF.maxMs);
		expect(note.shown).toBe(true);
		welcome();
		expect(note.shown).toBe(false);
		expect(told).toEqual([false, true, false]);
	});

	it('starts its grace over with each reconnect', async () => {
		const { note, last, welcome, advance } = await setUp();
		last().close(1006);
		await advance(RECONNECTING_GRACE_MS - 1);
		welcome();
		last().close(1006);
		await advance(RECONNECTING_GRACE_MS - 1);
		expect(note.shown).toBe(false);
		await advance(1);
		expect(note.shown).toBe(true);
	});

	it('goes once the stay is over, and its panel says why', async () => {
		const { note, last, advance } = await setUp();
		last().close(1006);
		await advance(RECONNECTING_GRACE_MS);
		expect(note.shown).toBe(true);
		last().open();
		last().close(4009, 'replaced');
		expect(note.shown).toBe(false);
	});

	it('goes once the player is out of the room, and never shows for a stay that ended', async () => {
		const { note, rooms, last, advance } = await setUp();
		last().close(1006);
		await advance(RECONNECTING_GRACE_MS);
		expect(note.shown).toBe(true);
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(note.shown).toBe(false);

		const second = await setUp();
		second.last().close(1006);
		await second.advance(RECONNECTING_GRACE_MS - 1);
		second.rooms.set({ kind: 'finding', way: 'mine' });
		await second.advance(RECONNECTING_GRACE_MS);
		expect(second.told).toEqual([false]);
	});
});
