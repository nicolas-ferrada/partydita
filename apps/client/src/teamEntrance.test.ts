// The entrance of one of Partydita's team, through a real room connection whose sockets a fake room
// answers: which of the room's messages are one, the notice each shows for a few seconds, and what
// the plaza is asked to play.
import {
	createRoomConnection,
	type OpenSocket,
	type RoomConnection,
	type RoomSession,
	type Timers,
} from '@partydita/core';
import {
	RECONNECT_BACKOFF,
	type RoomEvent,
	type RoomPlayer,
	type RoomRef,
	type RoomView,
	type Welcome,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { RoomsState } from './rooms';
import {
	followTeamEntrances,
	TEAM_NOTE_MS,
	teamEntrances,
	type EntrancePlaza,
	type TeamEntrance,
} from './teamEntrance';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const DEV = 'p-9e04d1b7';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const OTHER_ROOM: RoomRef = { roomId: 'b7c2'.repeat(16), code: 'PLZA' };

const person = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});
const dev = (id: string): RoomPlayer => ({ ...person(id), team: true });

/** The room's event as a member first connects, or takes a seat, with whether they're on the team. */
const joined = (id: string, team = true): RoomEvent => ({
	type: 'player_joined',
	data: { id, name: id, role: 'player', ...(team ? { team: true } : {}) },
});
const seated = (id: string): RoomEvent => ({ type: 'audience_seated', data: { id } });

const view = (seq: number, players: readonly RoomPlayer[]) =>
	({
		id: ROOM.roomId,
		code: ROOM.code,
		seq,
		step: 0,
		hostId: SOL,
		players,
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
	}) satisfies RoomView;

describe('teamEntrances', () => {
	it('is each member of the team the events say first connected, in their order', () => {
		expect(teamEntrances([joined(DEV)])).toEqual([DEV]);
		expect(teamEntrances([joined(DEV), joined(LUNA, false), joined(SOL)])).toEqual([DEV, SOL]);
	});

	it('is nobody for a member the room doesn’t mark, or a bot', () => {
		expect(teamEntrances([joined(LUNA, false)])).toEqual([]);
		const bot = {
			type: 'player_joined',
			data: { id: '@bot:1', name: 'Pixel', role: 'player', bot: true },
		};
		expect(teamEntrances([bot])).toEqual([]);
		expect(teamEntrances([])).toEqual([]);
	});

	it('is nobody for a seat taken from the audience, whoever else enters with it', () => {
		expect(teamEntrances([seated(DEV), joined(DEV)])).toEqual([]);
		expect(teamEntrances([seated(SOL), joined(SOL), joined(DEV)])).toEqual([DEV]);
		// The seat comes before its join: a join before another's seat is still a first connection.
		expect(teamEntrances([joined(DEV), seated(SOL)])).toEqual([DEV]);
	});

	it('skips an event off its shape, and reads those after it', () => {
		const offShape = { type: 'player_joined', data: { id: DEV, team: true } };
		expect(teamEntrances([offShape, joined(SOL)])).toEqual([SOL]);
		expect(teamEntrances([{ type: 'vote_cast', data: { by: DEV } }, joined(DEV)])).toEqual([DEV]);
	});
});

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

/** Lets what's on its way settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

interface FakeSocket {
	open(): void;
	receive(message: object): void;
	close(code: number): void;
}

/** A plaza that records the entrances it's asked to play, and draws them or not, as told. */
function recordingPlaza(draws = true) {
	const asked: string[] = [];
	const plaza: EntrancePlaza = {
		entrance: (id) => {
			asked.push(id);
			return draws;
		},
	};
	return { plaza, asked };
}

/**
 * The player, Luna, and the stay's real connection, behind whose sockets a fake room sends what the
 * test says: a `welcome`, then each change of the room with its events.
 */
function setUp() {
	const clock = fakeClock();
	const sockets: FakeSocket[] = [];
	const openSocket: OpenSocket = (_path, events) => {
		sockets.push({
			open: () => events.open(),
			receive: (message) => events.message(JSON.stringify(message)),
			close: (code) => events.close(code, ''),
		});
		return { send: () => {}, close: () => {} };
	};
	const session = {
		state: null,
		renewBeforeTicket: () => Promise.resolve(true),
		send: () => Promise.resolve({ ticket: 'tkt' }),
	} as unknown as RoomSession;
	const connect = (room: RoomRef): RoomConnection =>
		createRoomConnection({
			room,
			session,
			platform: 'web',
			openSocket,
			timers: clock.timers,
			now: clock.now,
			random: () => 0,
		});
	let state: RoomsState = { kind: 'finding', way: 'mine' };
	const runs = new Set<(state: RoomsState) => void>();
	const rooms = {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => {
				runs.delete(run);
			};
		},
	};
	const setRooms = (next: RoomsState): void => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	const entrances = followTeamEntrances({ rooms, timers: clock.timers });
	const seen: (TeamEntrance | null)[] = [];
	entrances.subscribe((note) => seen.push(note));
	let seq = 1;
	const last = (): FakeSocket => {
		const socket = sockets.at(-1);
		if (!socket) throw new Error('No socket was opened');
		return socket;
	};
	const welcome = (players: readonly RoomPlayer[]): Welcome => ({
		t: 'welcome',
		you: LUNA,
		seq,
		serverTime: Date.UTC(2026, 10, 20, 12),
		view: view(seq, players),
		private: null,
		online: players.map(({ id }) => id),
	});
	return {
		entrances,
		seen,
		clock,
		/** The player's stay opens in `room`, its socket open, with no `welcome` yet. */
		async open(room: RoomRef = ROOM) {
			setRooms({ kind: 'room', room, way: 'code', connection: connect(room) });
			await settle();
			last().open();
		},
		/** The room welcomes the player with its `players`. */
		async welcome(players: readonly RoomPlayer[]) {
			last().receive(welcome(players));
			await settle();
		},
		/** The room's next change, which leaves it with `players`, with its `events`. */
		change(players: readonly RoomPlayer[], events: readonly RoomEvent[], t = 'state') {
			seq += 1;
			last().receive({ t, seq, cid: null, by: null, events, view: view(seq, players) });
		},
		/** The socket drops, and the room opens again, its `welcome` with `players`. */
		async reconnect(players: readonly RoomPlayer[]) {
			last().close(1006);
			clock.advance(RECONNECT_BACKOFF.firstMs + RECONNECT_BACKOFF.jitterMs);
			await settle();
			last().open();
			seq += 1;
			last().receive(welcome(players));
			await settle();
		},
		leave: () => setRooms({ kind: 'finding', way: 'mine' }),
	};
}

describe('followTeamEntrances', () => {
	it('shows the notice as one of the team first connects, for a few seconds', async () => {
		const room = setUp();
		await room.open();
		await room.welcome([person(LUNA), person(SOL)]);
		expect(room.entrances.state).toBeNull();
		room.change([person(LUNA), person(SOL), dev(DEV)], [joined(DEV)]);
		expect(room.entrances.state).toEqual({ count: 1, drawn: false });
		room.clock.advance(TEAM_NOTE_MS - 1);
		expect(room.entrances.state).not.toBeNull();
		room.clock.advance(1);
		expect(room.entrances.state).toBeNull();
	});

	it('asks the plaza to play it on them, and says whether it draws it', async () => {
		const room = setUp();
		const drawing = recordingPlaza(true);
		const stop = room.entrances.attach(drawing.plaza);
		await room.open();
		await room.welcome([person(LUNA)]);
		room.change([person(LUNA), dev(DEV)], [joined(DEV)]);
		expect(drawing.asked).toEqual([DEV]);
		expect(room.entrances.state?.drawn).toBe(true);

		// A plaza that doesn't draw it, as one hidden: confetti over the screen instead.
		stop();
		const hidden = recordingPlaza(false);
		room.entrances.attach(hidden.plaza);
		room.change([person(LUNA), dev(DEV), dev(SOL)], [joined(SOL)]);
		expect(hidden.asked).toEqual([SOL]);
		expect(drawing.asked).toEqual([DEV]);
		expect(room.entrances.state).toEqual({ count: 2, drawn: false });
	});

	it('plays every one of several, and counts them as one notice', async () => {
		const room = setUp();
		const drawing = recordingPlaza();
		room.entrances.attach(drawing.plaza);
		await room.open();
		await room.welcome([person(LUNA)]);
		room.change([person(LUNA), dev(DEV), dev(SOL)], [joined(DEV), joined(SOL)]);
		expect(drawing.asked).toEqual([DEV, SOL]);
		expect(room.entrances.state).toEqual({ count: 1, drawn: true });
	});

	it('shows a new one as new, from its own few seconds', async () => {
		const room = setUp();
		await room.open();
		await room.welcome([person(LUNA)]);
		room.change([person(LUNA), dev(DEV)], [joined(DEV)]);
		room.clock.advance(TEAM_NOTE_MS / 2);
		room.change([person(LUNA), dev(DEV), dev(SOL)], [joined(SOL)]);
		expect(room.entrances.state?.count).toBe(2);
		room.clock.advance(TEAM_NOTE_MS - 1);
		expect(room.entrances.state).not.toBeNull();
		room.clock.advance(1);
		expect(room.entrances.state).toBeNull();
	});

	it('plays on the newcomer’s own screen, its arrival heard before the room’s welcome too', async () => {
		const room = setUp();
		const drawing = recordingPlaza();
		room.entrances.attach(drawing.plaza);
		await room.open();
		room.change([person(SOL), dev(LUNA)], [joined(LUNA)]);
		expect(drawing.asked).toEqual([LUNA]);
		expect(room.entrances.state?.count).toBe(1);
		await room.welcome([person(SOL), dev(LUNA)]);
		expect(room.entrances.state?.count).toBe(1);
	});

	it('is no entrance for one already there, as the welcome or a reconnection gives them', async () => {
		const room = setUp();
		await room.open();
		await room.welcome([person(LUNA), dev(DEV)]);
		room.change([person(LUNA), dev(DEV), person(SOL)], [joined(SOL, false)]);
		await room.reconnect([person(LUNA), dev(DEV), person(SOL)]);
		expect(room.seen).toEqual([null]);
	});

	it('is no entrance for a seat one of the team takes from the audience', async () => {
		const room = setUp();
		await room.open();
		await room.welcome([person(LUNA)]);
		room.change([person(LUNA), dev(DEV)], [seated(DEV), joined(DEV)]);
		expect(room.seen).toEqual([null]);
	});

	it('hears it in a change the room doesn’t keep too, and nothing in other messages', async () => {
		const room = setUp();
		await room.open();
		await room.welcome([person(LUNA)]);
		room.change([person(LUNA), dev(DEV)], [joined(DEV)], 'fx');
		expect(room.entrances.state?.count).toBe(1);
	});

	it('forgets the notice as the stay ends, and follows the next one', async () => {
		const room = setUp();
		await room.open();
		await room.welcome([person(LUNA)]);
		room.change([person(LUNA), dev(DEV)], [joined(DEV)]);
		room.leave();
		expect(room.entrances.state).toBeNull();
		await room.open(OTHER_ROOM);
		await room.welcome([person(LUNA)]);
		room.change([person(LUNA), dev(SOL)], [joined(SOL)]);
		expect(room.entrances.state?.count).toBe(2);
	});

	it('asks no plaza once it’s let go', async () => {
		const room = setUp();
		const drawing = recordingPlaza();
		const stop = room.entrances.attach(drawing.plaza);
		stop();
		await room.open();
		await room.welcome([person(LUNA)]);
		room.change([person(LUNA), dev(DEV)], [joined(DEV)]);
		expect(drawing.asked).toEqual([]);
		expect(room.entrances.state?.drawn).toBe(false);
	});
});
