// The pluck as someone joins the room, through a real room connection whose sockets a fake room
// answers: what each message the room sends plays, at the player's volume through the page's sound.
import {
	createRoomConnection,
	type OpenSocket,
	type RoomConnection,
	type RoomSession,
	type Timers,
} from '@partydita/core';
import type { GameSound } from '@partydita/game-kit';
import {
	RECONNECT_BACKOFF,
	type GameState,
	type RoomPlayer,
	type RoomRef,
	type RoomView,
	type Welcome,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { RoomsState } from '../rooms';
import { JOIN_SOUND, playOnJoin, someoneJoined } from './joinSound';
import { createPageSound, type PageAudio } from './pageSound';
import { VOLUME_GAINS, type Volume } from './volume';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const RIO = 'p-9e04d1b7';
const BOT = '@bot:1';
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

const bot = (id: string): RoomPlayer => ({ ...person(id), platform: 'bot', level: null });

const GAME: GameState = { id: 'impostor', phase: 'clues', deadline: null, view: {} };

const view = (seq: number, players: readonly RoomPlayer[], game: GameState | null = null) =>
	({
		id: ROOM.roomId,
		code: ROOM.code,
		seq,
		step: 0,
		hostId: SOL,
		players,
		contentLocale: 'en',
		selectedGame: null,
		game,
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

/** A socket the room opened. */
interface FakeSocket {
	open(): void;
	receive(message: object): void;
	close(code: number): void;
}

/** The page's sound, as far as the pluck asks it: what it fetched ahead and what it played. */
function recordingSound() {
	const loaded: string[] = [];
	const played: string[] = [];
	const sound: GameSound = {
		load: (urls) => void loaded.push(...urls),
		play: (url) => void played.push(url),
	};
	return { sound, loaded, played };
}

/**
 * The player, Luna, and the stay's real connection, behind whose sockets a fake room sends what the
 * test says: a `welcome` as each socket opens, then each change of the room.
 */
function setUp(sound: GameSound = recordingSound().sound) {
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
	const stop = playOnJoin({ rooms, sound });
	let seq = 1;
	const last = (): FakeSocket => {
		const socket = sockets.at(-1);
		if (!socket) throw new Error('No socket was opened');
		return socket;
	};
	const welcome = (players: readonly RoomPlayer[], game: GameState | null = null): Welcome => ({
		t: 'welcome',
		you: LUNA,
		seq,
		serverTime: Date.UTC(2026, 10, 11, 12),
		view: view(seq, players, game),
		private: null,
		online: players.map(({ id }) => id),
	});
	return {
		stop,
		/** The player gets into `room`, a new stay, which welcomes them with its `players`. */
		async enter(
			players: readonly RoomPlayer[],
			room: RoomRef = ROOM,
			game: GameState | null = null,
		) {
			const connection = connect(room);
			setRooms({ kind: 'room', room, way: 'code', connection });
			await settle();
			last().open();
			last().receive(welcome(players, game));
			await settle();
		},
		leave: () => setRooms({ kind: 'finding', way: 'mine' }),
		/** The room's next change, which leaves it with `players`, and `game` running, if any. */
		change(players: readonly RoomPlayer[], game: GameState | null = null) {
			seq += 1;
			last().receive({
				t: 'state',
				seq,
				cid: null,
				by: null,
				events: [],
				view: view(seq, players, game),
			});
		},
		/** The room's welcome again on the same socket, as the answer to a `hello`. */
		welcomeAgain(players: readonly RoomPlayer[]) {
			seq += 1;
			last().receive(welcome(players));
		},
		/** Who's here now, as the room says it. */
		presence(online: readonly string[]) {
			last().receive({ t: 'presence', online });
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
	};
}

describe('someoneJoined', () => {
	const room = (players: readonly RoomPlayer[], game: GameState | null = null) => ({
		you: LUNA,
		seq: 1,
		view: view(1, players, game),
		private: null,
		online: [],
	});

	it('is someone the room didn’t have, a bot too, never the player', () => {
		const before = [person(LUNA), person(SOL)];
		expect(someoneJoined(before, room([...before, person(RIO)]))).toBe(true);
		expect(someoneJoined(before, room([...before, bot(BOT)]))).toBe(true);
		expect(someoneJoined([person(SOL)], room(before))).toBe(false);
	});

	it('is nobody when the room has no one new: the same, fewer, or in another order', () => {
		const before = [person(LUNA), person(SOL), person(RIO)];
		expect(someoneJoined(before, room(before))).toBe(false);
		expect(someoneJoined(before, room([person(LUNA), person(RIO)]))).toBe(false);
		expect(someoneJoined(before, room([person(RIO), person(LUNA), person(SOL)]))).toBe(false);
	});

	it('is nobody while a game runs, whoever arrives', () => {
		const before = [person(LUNA), person(SOL)];
		expect(someoneJoined(before, room([...before, person(RIO)], GAME))).toBe(false);
	});

	it('is only a person in a public room, which seats its own bots as people leave', () => {
		const open = (players: readonly RoomPlayer[]) => {
			const shown = room(players);
			return { ...shown, view: { ...shown.view, hostId: null, public: true as const } };
		};
		// Sol left, and the room seated a bot in his place.
		expect(someoneJoined([person(LUNA), person(SOL)], open([person(LUNA), bot(BOT)]))).toBe(false);
		// Rio came, and the room took a bot out for him.
		expect(
			someoneJoined(
				[person(LUNA), bot(BOT), bot('@bot:2')],
				open([person(LUNA), person(RIO), bot(BOT)]),
			),
		).toBe(true);
	});
});

describe('playOnJoin', () => {
	it('plays once as someone else joins the room, and fetches the file as the player gets in', async () => {
		const { sound, loaded, played } = recordingSound();
		const { enter, change } = setUp(sound);
		await enter([person(SOL), person(LUNA)]);
		expect(loaded).toContain(JOIN_SOUND);
		expect(played).toEqual([]);
		change([person(SOL), person(LUNA), person(RIO)]);
		expect(played).toEqual([JOIN_SOUND]);
		// The room's next change keeps them: nothing more.
		change([person(SOL), person(LUNA), person(RIO)]);
		expect(played).toEqual([JOIN_SOUND]);
	});

	it('plays as a bot joins', async () => {
		const { sound, played } = recordingSound();
		const { enter, change } = setUp(sound);
		await enter([person(SOL), person(LUNA)]);
		change([person(SOL), person(LUNA), bot(BOT)]);
		expect(played).toEqual([JOIN_SOUND]);
	});

	it('plays once for each change that brings someone, two at once as one', async () => {
		const { sound, played } = recordingSound();
		const { enter, change } = setUp(sound);
		await enter([person(LUNA)]);
		change([person(LUNA), person(SOL), bot(BOT)]);
		change([person(LUNA), person(SOL), bot(BOT), person(RIO)]);
		expect(played).toEqual([JOIN_SOUND, JOIN_SOUND]);
	});

	it('plays nothing as the player gets in, for those already there', async () => {
		const { sound, played } = recordingSound();
		const { enter } = setUp(sound);
		await enter([person(SOL), bot(BOT), person(LUNA)]);
		expect(played).toEqual([]);
	});

	it('plays nothing for someone the welcome of a reconnection brings', async () => {
		const { sound, played } = recordingSound();
		const { enter, reconnect, change } = setUp(sound);
		await enter([person(SOL), person(LUNA)]);
		await reconnect([person(SOL), person(LUNA), person(RIO)]);
		expect(played).toEqual([]);
		// And from that welcome on, as before.
		change([person(SOL), person(LUNA), person(RIO), bot(BOT)]);
		expect(played).toEqual([JOIN_SOUND]);
	});

	it('plays nothing for someone a fresh welcome on the same socket brings', async () => {
		const { sound, played } = recordingSound();
		const { enter, welcomeAgain } = setUp(sound);
		await enter([person(SOL), person(LUNA)]);
		welcomeAgain([person(SOL), person(LUNA), person(RIO)]);
		expect(played).toEqual([]);
	});

	it('plays nothing as someone joins during a game, nor for them once it ends', async () => {
		const { sound, played } = recordingSound();
		const { enter, change } = setUp(sound);
		await enter([person(SOL), person(LUNA)]);
		change([person(SOL), person(LUNA)], GAME);
		change([person(SOL), person(LUNA), person(RIO)], GAME);
		change([person(SOL), person(LUNA), person(RIO)]);
		expect(played).toEqual([]);
	});

	it('plays nothing as someone leaves, steps away or comes back', async () => {
		const { sound, played } = recordingSound();
		const { enter, change, presence } = setUp(sound);
		await enter([person(SOL), person(LUNA), person(RIO)]);
		presence([LUNA, RIO]);
		presence([LUNA, RIO, SOL]);
		change([person(SOL), person(LUNA)]);
		expect(played).toEqual([]);
	});

	it('plays again for someone who left and comes back into the room', async () => {
		const { sound, played } = recordingSound();
		const { enter, change } = setUp(sound);
		await enter([person(SOL), person(LUNA), person(RIO)]);
		change([person(SOL), person(LUNA)]);
		change([person(SOL), person(LUNA), person(RIO)]);
		expect(played).toEqual([JOIN_SOUND]);
	});

	it('starts afresh in each stay, and plays nothing out of one or once stopped', async () => {
		const { sound, played } = recordingSound();
		const { enter, leave, change, stop } = setUp(sound);
		await enter([person(SOL), person(LUNA)]);
		leave();
		await enter([person(SOL), person(LUNA), person(RIO)], OTHER_ROOM);
		expect(played).toEqual([]);
		stop();
		change([person(SOL), person(LUNA), person(RIO), bot(BOT)]);
		expect(played).toEqual([]);
	});

	describe('through the page’s sound', () => {
		/** The page's sound over an audio context that records what it starts, at `volume`. */
		function pageSound(volume: Volume) {
			const window = new EventTarget();
			const started: { readonly url: string; readonly gain: number }[] = [];
			let state = 'suspended';
			const audio: PageAudio<string> = {
				get state() {
					return state;
				},
				resume() {
					state = 'running';
					return Promise.resolve();
				},
				suspend: () => Promise.resolve(),
				decode: (data) => Promise.resolve(new TextDecoder().decode(data)),
				start: (url, gain) => void started.push({ url, gain }),
				stopAll: () => {},
			};
			const sound = createPageSound({
				window,
				document: Object.assign(new EventTarget(), { visibilityState: 'visible' as const }),
				activated: () => true,
				createAudio: () => audio,
				fetchFile: (url) => Promise.resolve(new TextEncoder().encode(url).buffer),
				volume: () => VOLUME_GAINS[volume],
				now: () => 0,
			});
			// The player's first press, which lets the page play.
			window.dispatchEvent(new Event('pointerdown'));
			return { sound, started };
		}

		it.each(['veryLow', 'low', 'medium', 'high'] as const)(
			'plays at the player’s volume, %s',
			async (volume) => {
				const { sound, started } = pageSound(volume);
				const { enter, change } = setUp(sound);
				await enter([person(SOL), person(LUNA)]);
				change([person(SOL), person(LUNA), person(RIO)]);
				await settle();
				expect(started).toEqual([{ url: JOIN_SOUND, gain: VOLUME_GAINS[volume] }]);
			},
		);

		it('plays nothing with the sound off', async () => {
			const { sound, started } = pageSound('off');
			const { enter, change } = setUp(sound);
			await enter([person(SOL), person(LUNA)]);
			change([person(SOL), person(LUNA), person(RIO)]);
			await settle();
			expect(started).toEqual([]);
		});
	});
});
