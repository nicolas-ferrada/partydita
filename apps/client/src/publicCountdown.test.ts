// A public room's countdown as the plaza follows it, from fake views of the room: when it starts and
// which game, while the view counts it, its start going later as people come; who arrived, for a few
// seconds, someone new in it meanwhile; and what the plaza says over Play and shows big in its last
// seconds.
import {
	LOCALES,
	translator,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
	type ServerClock,
	type Timers,
} from '@partydita/core';
import type { RoomPlayer, RoomRef, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { GameRegistry } from './gameHost/registry';
import {
	ARRIVAL_MS,
	arrivedAs,
	countdownText,
	followCountdown,
	LAST_SECONDS,
	lastSecond,
	lastSecondText,
} from './publicCountdown';
import type { RoomsState } from './rooms';

const LUNA = 'p-5b0f3c2e';
const SOL = 'p-c71d2a90';
const BETO = 'p-9e04b7d1';
const BOT = '@bot:1';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
// The server's time as the room counts, in ms.
const NOW = 1_793_551_000_000;

const SHUFFLE = { en: 'Shuffle', es: 'Zapping', pt: 'Zapping' };
/** The games this app has, as far as the countdown reads them: their names. */
const REGISTRY = { shuffle: { name: SHUFFLE } } as unknown as GameRegistry;

const player = (id: string, name: string, platform = 'web'): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform,
	avatar: null,
	character: null,
	level: platform === 'bot' ? null : 1,
});

const LUNA_SOL_BOT = [player(LUNA, 'Luna'), player(SOL, 'Sol'), player(BOT, 'Pixel', 'bot')];

/**
 * Luna's public room, with Sol and a bot, the Zapping picked, counting down to `startAt` unless
 * it's undefined, with `players` in it.
 */
function room(
	startAt: number | undefined,
	players: readonly RoomPlayer[] = LUNA_SOL_BOT,
	extra: Partial<RoomView> = {},
): RoomSnapshot {
	const view: RoomView = {
		id: ROOM.roomId,
		code: ROOM.code,
		seq: 1,
		step: 0,
		hostId: null,
		contentLocale: 'es',
		public: true,
		...(startAt === undefined ? {} : { startAt }),
		players,
		selectedGame: { id: 'shuffle', options: {} },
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
		...extra,
	};
	return { you: LUNA, seq: 1, view, private: null, online: players.map(({ id }) => id) };
}

/** The same room with Beto, who just came, after the others and before the bot. */
const withBeto = (startAt: number | undefined): RoomSnapshot =>
	room(startAt, [player(LUNA, 'Luna'), player(SOL, 'Sol'), player(BETO, 'Beto'), LUNA_SOL_BOT[2]!]);

const inRoom = (snapshot: RoomSnapshot): RoomConnectionState => ({ phase: 'in', room: snapshot });

const CLOCK: ServerClock = { now: () => NOW };

/** A stay whose connection tells what the test sets, as a real one does on every change. */
function fakeStay(clock: ServerClock = CLOCK) {
	let state: RoomConnectionState = { phase: 'connecting' };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const connection = {
		clock,
		subscribe(run: (state: RoomConnectionState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
	} as unknown as RoomConnection;
	return {
		connection,
		set(next: RoomConnectionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** The player's way into rooms, which the test moves from one stay to the next. */
function fakeRooms() {
	let state: RoomsState = { kind: 'finding', way: 'public' };
	const runs = new Set<(state: RoomsState) => void>();
	const tell = (next: RoomsState) => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => runs.delete(run);
		},
		enter: (connection: RoomConnection) =>
			tell({ kind: 'room', room: ROOM, way: 'public', connection }),
		leave: () => tell({ kind: 'finding', way: 'public' }),
	};
}

/** Timers that run only when the test moves the time on. */
function fakeTimers() {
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
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due].sort(([, a], [, b]) => a.at - b.at)) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

/** The countdown following one stay, which the test drives, as Luna comes into `first`. */
function inAStay(first: RoomSnapshot) {
	const rooms = fakeRooms();
	const time = fakeTimers();
	const countdown = followCountdown({ rooms, registry: REGISTRY, timers: time.timers });
	const stay = fakeStay();
	rooms.enter(stay.connection);
	stay.set(inRoom(first));
	return { rooms, time, countdown, stay };
}

describe('who arrived while a public room counts down', () => {
	it('is the one the view has that the last one didn’t, as its start goes later', () => {
		expect(arrivedAs(room(NOW + 4_000), withBeto(NOW + 20_000))).toBe('Beto');
	});

	it('is them too where the start stays, at its longest, or their coming started it', () => {
		expect(arrivedAs(room(NOW + 25_000), withBeto(NOW + 25_000))).toBe('Beto');
		expect(arrivedAs(room(undefined), withBeto(NOW + 20_000))).toBe('Beto');
	});

	it('is nobody with nobody new, where it doesn’t count, or with no view before', () => {
		expect(arrivedAs(room(NOW + 4_000), room(NOW + 20_000))).toBeUndefined();
		expect(arrivedAs(room(NOW + 4_000), withBeto(undefined))).toBeUndefined();
		expect(arrivedAs(undefined, withBeto(NOW + 20_000))).toBeUndefined();
	});

	it('is nobody back from away or a reload, whom the last view listed already', () => {
		const away: RoomSnapshot = { ...withBeto(NOW + 20_000), online: [LUNA, SOL] };
		expect(arrivedAs(away, withBeto(NOW + 20_000))).toBeUndefined();
	});

	it('is never a bot, which the room seats by itself, nor the player', () => {
		const alone = room(NOW + 4_000, [player(SOL, 'Sol')]);
		const bot = room(NOW + 20_000, [player(SOL, 'Sol'), player('@bot:2', 'Nova', 'bot')]);
		expect(arrivedAs(alone, bot)).toBeUndefined();
		const you = room(NOW + 20_000, [player(SOL, 'Sol'), player(LUNA, 'Luna')]);
		expect(arrivedAs(alone, you)).toBeUndefined();
	});

	it('is the last of several who came at once, as a move brings them', () => {
		const both = room(NOW + 20_000, [
			...LUNA_SOL_BOT,
			player(BETO, 'Beto'),
			player('p-ana', 'Ana'),
		]);
		expect(arrivedAs(room(NOW + 4_000), both)).toBe('Ana');
	});
});

describe('a public room’s countdown, as the plaza follows it', () => {
	it('says when the room starts the game, on the stay’s clock, and which game, while it counts', () => {
		const { countdown } = inAStay(room(NOW + 15_000));
		expect(countdown.state).toEqual({ startAt: NOW + 15_000, clock: CLOCK, game: SHUFFLE });
	});

	it('names no game for one this app doesn’t have', () => {
		const { countdown } = inAStay(
			room(NOW + 15_000, LUNA_SOL_BOT, { selectedGame: { id: 'newer', options: {} } }),
		);
		expect(countdown.state?.game).toBeNull();
	});

	it('is nothing while the room doesn’t count, and follows it as it starts and stops', () => {
		const { countdown, stay } = inAStay(room(undefined));
		expect(countdown.state).toBeNull();
		stay.set(inRoom(room(NOW + 10_000)));
		expect(countdown.state?.startAt).toBe(NOW + 10_000);
		stay.set(inRoom(room(undefined)));
		expect(countdown.state).toBeNull();
	});

	it('is nothing out of a room, and nothing of the last stay’s in the next', () => {
		const { countdown, rooms, stay } = inAStay(room(NOW + 4_000));
		stay.set(inRoom(withBeto(NOW + 20_000)));
		rooms.leave();
		expect(countdown.state).toBeNull();
		const next = fakeStay();
		rooms.enter(next.connection);
		expect(countdown.state).toBeNull();
		next.set(inRoom(withBeto(NOW + 20_000)));
		expect(countdown.state).toEqual({ startAt: NOW + 20_000, clock: CLOCK, game: SHUFFLE });
	});

	it('reads its start from every view, later as people come, or sooner as a move starts it again', () => {
		const { countdown, stay } = inAStay(room(NOW + 10_000));
		stay.set(inRoom(withBeto(NOW + 20_000)));
		expect(countdown.state?.startAt).toBe(NOW + 20_000);
		stay.set(inRoom(withBeto(NOW + 10_000)));
		expect(countdown.state?.startAt).toBe(NOW + 10_000);
	});

	it('keeps the room as it last was while it opens again', () => {
		const { countdown, stay } = inAStay(room(NOW + 10_000));
		stay.set({ phase: 'reconnecting', room: room(NOW + 10_000) });
		expect(countdown.state?.startAt).toBe(NOW + 10_000);
	});

	it('tells nothing new where nothing it shows changed', () => {
		const { countdown, stay } = inAStay(room(NOW + 10_000));
		const told: unknown[] = [];
		countdown.subscribe((now) => told.push(now));
		stay.set(inRoom(room(NOW + 10_000, LUNA_SOL_BOT, { seq: 2 })));
		expect(told).toHaveLength(1);
	});
});

describe('who arrived, as the plaza and the lobby say it', () => {
	it('shows for a few seconds as someone new comes while it counts, then goes', () => {
		const { countdown, stay, time } = inAStay(room(NOW + 4_000));
		stay.set(inRoom(withBeto(NOW + 20_000)));
		expect(countdown.state).toEqual({
			startAt: NOW + 20_000,
			clock: CLOCK,
			game: SHUFFLE,
			arrived: 'Beto',
		});
		time.advance(ARRIVAL_MS - 1);
		expect(countdown.state?.arrived).toBe('Beto');
		time.advance(1);
		expect(countdown.state).toEqual({ startAt: NOW + 20_000, clock: CLOCK, game: SHUFFLE });
	});

	it('isn’t told as the player comes into a room that counts', () => {
		const { countdown } = inAStay(withBeto(NOW + 20_000));
		expect(countdown.state?.arrived).toBeUndefined();
	});

	it('is told where someone came with the countdown at its longest, its start unchanged', () => {
		const { countdown, stay } = inAStay(withBeto(NOW + 20_000));
		stay.set(inRoom(room(NOW + 20_000, [...withBeto(NOW).view.players, player('p-ana', 'Ana')])));
		expect(countdown.state?.arrived).toBe('Ana');
	});

	it('gives way to the next one who arrives, for as long again', () => {
		const { countdown, stay, time } = inAStay(room(NOW + 4_000));
		stay.set(inRoom(withBeto(NOW + 20_000)));
		time.advance(ARRIVAL_MS - 1_000);
		const ana = room(NOW + 22_000, [...withBeto(NOW).view.players, player('p-ana', 'Ana')]);
		stay.set(inRoom(ana));
		expect(countdown.state?.arrived).toBe('Ana');
		time.advance(ARRIVAL_MS - 1);
		expect(countdown.state?.arrived).toBe('Ana');
		time.advance(1);
		expect(countdown.state?.arrived).toBeUndefined();
	});

	it('goes as the countdown stops, as the room starts the game, and isn’t told again after', () => {
		const { countdown, stay, time } = inAStay(room(NOW + 4_000));
		stay.set(inRoom(withBeto(NOW + 20_000)));
		stay.set(inRoom(withBeto(undefined)));
		expect(countdown.state).toBeNull();
		stay.set(inRoom(withBeto(NOW + 30_000)));
		expect(countdown.state?.arrived).toBeUndefined();
		time.advance(ARRIVAL_MS);
		expect(countdown.state?.startAt).toBe(NOW + 30_000);
	});
});

describe('what the plaza says over Play while it counts', () => {
	it.each(LOCALES)('names the game and its seconds, two digits wide, in %s', (locale) => {
		const i18n = { locale, t: translator(locale) };
		const ten = countdownText(i18n, SHUFFLE, 10);
		const nine = countdownText(i18n, SHUFFLE, 9);
		expect(ten).toBe(i18n.t('bar.startsIn', { game: SHUFFLE[locale], seconds: '10' }));
		expect(ten).toContain(SHUFFLE[locale]);
		expect(nine.length).toBe(ten.length);
	});

	it('says the lobby’s words for a game this app doesn’t have', () => {
		const i18n = { locale: 'en' as const, t: translator('en') };
		expect(countdownText(i18n, null, 15)).toBe(i18n.t('kit.nextIn', { seconds: '15' }));
	});
});

describe('what the countdown’s last seconds show big', () => {
	it('shows each of the last seconds, then “Go!” until the room starts the game', () => {
		expect([5, 4, 3, 2, 1, 0].map(lastSecond)).toEqual([undefined, undefined, 3, 2, 1, 'go']);
		expect(lastSecond(LAST_SECONDS)).toBe(LAST_SECONDS);
	});

	it('shows nothing before the server’s clock is known', () => {
		expect(lastSecond(null)).toBeUndefined();
	});

	it('says each second, then “Go!” in the language on screen', () => {
		expect(lastSecondText({ t: translator('en') }, 3)).toBe(3);
		expect(lastSecondText({ t: translator('en') }, 'go')).toBe('Go!');
		expect(lastSecondText({ t: translator('es') }, 'go')).toBe('¡Ya!');
	});
});
