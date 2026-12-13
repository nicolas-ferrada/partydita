// A game's lobby where it's launched from, with a second game, fake, that the client knows only
// through the registry: its own lobby mounts with the room's lobby, its own texts and game-kit's,
// sends the room's actions, follows the room, and who arrived while a public room counts down,
// takes Back and Start's keys, gets its picture drawn where the place draws one, and goes as the
// place lets it go.
import {
	translator,
	type ActionOutcome,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import type { GameModule, LobbyContext, LobbySnapshot } from '@partydita/game-kit';
import {
	selectGame,
	type Action,
	type ContentLocale,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fakeCard } from './fakeCard';
import {
	lobbyBack,
	lobbyLauncher,
	lobbySnapshot,
	lobbyStart,
	type LobbyElsewhere,
	type LobbyLauncherOptions,
} from './lobby';
import { listedGames, type GameRegistry, type ListedGame } from './registry';

const SOL = 'p-sol';
const LUNA = 'p-luna';
const BOT = '@bot:1';
// The server's time, as the stay's clock says it.
const NOW = 1_793_551_000_000;

const player = (id: string, name: string, platform = 'web'): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform,
	avatar: null,
	character: null,
	level: platform === 'bot' ? null : 1,
});

/** The room as Luna's stay keeps it, Sol hosting, with a bot, and `extra` over it. */
function roomWith(extra: Partial<RoomView> = {}): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: SOL,
		contentLocale: 'en',
		players: [player(SOL, 'Sol'), player(LUNA, 'Luna'), player(BOT, 'Robotina', 'bot')],
		selectedGame: { id: 'quiz', options: { rounds: 3 } },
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
		bots: { max: 2, seats: 0, humansOnly: ['quiz'] },
		...extra,
	};
	return { you: LUNA, seq: view.seq, view, private: null, online: [SOL, LUNA] };
}

// The fake game's own texts. The other language's are marked, not translated.
const en = { title: 'Trivia night', waiting: 'Waiting for {name}' } as const;
const es = { title: '[es] Trivia night', waiting: '[es] Waiting for {name}' };
const pt = { title: '[pt] Trivia night', waiting: '[pt] Waiting for {name}' };

// The languages of the games' words the build offers, as the test build does.
const CONTENT: readonly ContentLocale[] = ['es', 'en', 'pt'];

interface FakeLobby {
	readonly target: HTMLElement;
	readonly context: LobbyContext<typeof en>;
	/** Each snapshot of the room's lobby it was given, in order. */
	readonly seen: LobbySnapshot[];
	unmounted: boolean;
}

/** A second game, as its folder's module would export it: a lobby of its own, and no screen here. */
function fakeQuiz({ failing = false } = {}) {
	const lobbies: FakeLobby[] = [];
	const module: GameModule<typeof en> = {
		id: 'quiz',
		texts: { en, es, pt },
		mountLobby(target, context) {
			if (failing) throw new Error('broken');
			const lobby: FakeLobby = { target, context, seen: [], unmounted: false };
			const stop = context.room.subscribe((now) => lobby.seen.push(now));
			lobbies.push(lobby);
			return {
				unmount() {
					stop();
					lobby.unmounted = true;
				},
			};
		},
		mount() {
			throw new Error('Not played in this test');
		},
	};
	return { module, lobbies };
}

/** The registry with the fake game in it, launched from the trivia table: all the client learns of it. */
function registryWith(load: () => Promise<GameModule>, available = true): GameRegistry {
	return {
		quiz: {
			name: { en: 'Trivia night', es: es.title, pt: pt.title },
			card: fakeCard(),
			wheel: { en: 'Answer fast', es: '[es] Answer fast', pt: '[pt] Answer fast' },
			load,
			available,
		},
	};
}

/** A stay that the test moves from one state to the next, and that records the actions it sends. */
function fakeStay(room: RoomSnapshot = roomWith()) {
	let state: RoomConnectionState = { phase: 'in', room };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const acted: Action<string>[] = [];
	const done: ActionOutcome = { ok: true, answer: { t: 'ack', cid: 'cid-1' } };
	const connection: Pick<RoomConnection, 'subscribe' | 'state' | 'act' | 'clock'> = {
		clock: { now: () => NOW },
		subscribe(run) {
			const entry = (now: RoomConnectionState): void => run(now);
			runs.add(entry);
			entry(state);
			return () => void runs.delete(entry);
		},
		get state() {
			return state;
		},
		act(action) {
			acted.push(action);
			return Promise.resolve(done);
		},
	};
	return {
		connection,
		acted,
		done,
		set(next: RoomConnectionState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** Lets what the launcher awaits settle. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

function setUp({
	failing = false,
	loads = (module: GameModule) => Promise.resolve(module),
	newer = false,
	picture,
	invite,
	elsewhere,
	arrivals,
	room,
}: {
	failing?: boolean;
	loads?: (module: GameModule) => Promise<GameModule>;
	/** Whether the version watch finds a newer build out, as a check it's asked for answers. */
	newer?: boolean;
	picture?: (game: ListedGame, target: HTMLElement) => () => void;
	invite?: () => Promise<string>;
	elsewhere?: LobbyElsewhere;
	arrivals?: LobbyLauncherOptions['arrivals'];
	room?: RoomSnapshot;
} = {}) {
	const quiz = fakeQuiz({ failing });
	let locale: Locale = 'en';
	const reported: unknown[] = [];
	const registry = registryWith(() => loads(quiz.module));
	const [game] = listedGames(registry) as [ListedGame];
	const stay = fakeStay(room);
	const back = lobbyBack();
	const start = lobbyStart();
	const launch = lobbyLauncher({
		registry,
		locale: () => locale,
		contentLocales: CONTENT,
		// The app's translation in the language on screen, which game-kit's texts follow.
		kit: (key, ...args) => translator(locale)(key, ...args),
		report: (error) => reported.push(error),
		version: { checkNow: () => Promise.resolve(newer) },
		back,
		start,
		...(picture && { picture }),
		...(invite && { invite }),
		...(elsewhere && { elsewhere }),
		...(arrivals && { arrivals }),
	});
	return {
		quiz,
		game,
		stay,
		reported,
		back,
		start,
		launched: launch(game, stay.connection),
		setLocale: (next: Locale) => (locale = next),
	};
}

/** Where the place draws the lobby: the game draws in it, and the launcher only hands it on. */
const target = (): HTMLElement => ({}) as HTMLElement;

describe('the room’s lobby, as a game’s lobby draws it', () => {
	it('says who’s in the room, who hosts, the game picked, its options and the words’ language', () => {
		const lobby = lobbySnapshot(roomWith(), 'quiz', CONTENT);
		expect(lobby.selected).toEqual({ id: 'quiz', options: { rounds: 3 } });
		expect(lobby.contentLocale).toBe('en');
		expect(lobby.contentLocales).toEqual(CONTENT);
		expect(lobby.members.map(({ name, host, you, bot }) => [name, host, you, bot])).toEqual([
			['Sol', true, false, false],
			['Luna', false, true, false],
			['Robotina', false, false, true],
		]);
	});

	it('says whether one more bot fits, and whether bots play this game or watch it', () => {
		expect(lobbySnapshot(roomWith(), 'quiz', CONTENT).bots).toEqual({ more: true, watch: true });
		expect(lobbySnapshot(roomWith(), 'rate', CONTENT).bots).toEqual({ more: true, watch: false });
		const full = roomWith({ bots: { max: 1, seats: 0, humansOnly: [] } });
		expect(lobbySnapshot(full, 'quiz', CONTENT).bots).toEqual({ more: false, watch: false });
	});

	it('has no bots to change while the room tells none, as during a game', () => {
		const { bots, ...during } = roomWith().view;
		expect(bots).toBeDefined();
		expect(lobbySnapshot({ ...roomWith(), view: during }, 'quiz', CONTENT).bots).toBeNull();
	});

	it('says when a public room starts the game by itself, while it counts down, and nothing otherwise', () => {
		const counting = roomWith({ public: true, hostId: null, startAt: NOW + 8_000 });
		expect(lobbySnapshot(counting, 'quiz', CONTENT).startAt).toBe(NOW + 8_000);
		expect(lobbySnapshot(roomWith({ public: true }), 'quiz', CONTENT)).not.toHaveProperty(
			'startAt',
		);
		expect(lobbySnapshot(roomWith(), 'quiz', CONTENT)).not.toHaveProperty('startAt');
	});

	it('says who arrived while its countdown runs, where it’s told, only while it counts down', () => {
		const counting = roomWith({ public: true, hostId: null, startAt: NOW + 20_000 });
		expect(lobbySnapshot(counting, 'quiz', CONTENT, undefined, 'Beto').arrived).toBe('Beto');
		expect(lobbySnapshot(counting, 'quiz', CONTENT)).not.toHaveProperty('arrived');
		const started = roomWith({ public: true, hostId: null });
		expect(lobbySnapshot(started, 'quiz', CONTENT, undefined, 'Beto')).not.toHaveProperty(
			'arrived',
		);
	});

	it('keeps a public room’s language, which nobody picks, and any other room’s open to the host', () => {
		expect(lobbySnapshot(roomWith({ public: true }), 'quiz', CONTENT).localeFixed).toBe(true);
		expect(lobbySnapshot(roomWith(), 'quiz', CONTENT)).not.toHaveProperty('localeFixed');
	});

	it('offers a public room’s way to one in another language where it’s given, and no other room’s', () => {
		const go = () => Promise.resolve(undefined);
		expect(lobbySnapshot(roomWith({ public: true }), 'quiz', CONTENT, go).goToLocale).toBe(go);
		const audience = { ...roomWith({ public: true }), you: 'p-sky', audience: { points: 0 } };
		expect(lobbySnapshot(audience, 'quiz', CONTENT, go).goToLocale).toBe(go);
		expect(lobbySnapshot(roomWith(), 'quiz', CONTENT, go)).not.toHaveProperty('goToLocale');
		expect(lobbySnapshot(roomWith({ public: true }), 'quiz', CONTENT)).not.toHaveProperty(
			'goToLocale',
		);
	});

	it('lets the host alone start, and in a public room, which it says, anyone seated too', () => {
		const luna = lobbySnapshot(roomWith(), 'quiz', CONTENT);
		expect(luna.mayStart).toBe(false);
		expect(luna).not.toHaveProperty('public');
		expect(lobbySnapshot({ ...roomWith(), you: SOL }, 'quiz', CONTENT).mayStart).toBe(true);
		const open = lobbySnapshot(roomWith({ public: true }), 'quiz', CONTENT);
		expect(open.mayStart).toBe(true);
		expect(open.public).toBe(true);
		const audience = { ...roomWith({ public: true }), you: 'p-sky', audience: { points: 0 } };
		expect(lobbySnapshot(audience, 'quiz', CONTENT).mayStart).toBe(false);
	});

	it('lets anyone seated in a public room, which has no host, lead its lobby, never the audience', () => {
		const open = { public: true, hostId: null } as const;
		for (const you of [SOL, LUNA]) {
			expect(lobbySnapshot({ ...roomWith(open), you }, 'quiz', CONTENT).mayStart, you).toBe(true);
		}
		const audience = { ...roomWith(open), you: 'p-sky', audience: { points: 0 } };
		expect(lobbySnapshot(audience, 'quiz', CONTENT).mayStart).toBe(false);
	});
});

describe('a game’s lobby where it’s launched from', () => {
	it('mounts a game the client knows only through the registry, with its own lobby', async () => {
		const { quiz, game, launched } = setUp();
		expect(game.id).toBe('quiz');
		expect(launched.state).toBe('loading');
		const where = target();
		launched.attach(where);
		await settled();
		expect(launched.state).toBe('shown');
		expect(quiz.lobbies).toHaveLength(1);
		const [lobby] = quiz.lobbies;
		expect(lobby?.target).toBe(where);
		expect(lobby?.seen).toEqual([lobbySnapshot(roomWith(), 'quiz', CONTENT)]);
	});

	it('gives it its own texts and game-kit’s, in the language on screen as it switches', async () => {
		const { quiz, launched, setLocale } = setUp();
		launched.attach(target());
		await settled();
		const { t, kit } = quiz.lobbies[0]?.context ?? expect.unreachable();
		expect(t('waiting', { name: 'Sol' })).toBe('Waiting for Sol');
		expect(kit('lobby.players', { count: 2 })).toBe(
			translator('en')('lobby.players', { count: 2 }),
		);
		setLocale('es');
		expect(t('title')).toBe('[es] Trivia night');
		expect(kit('lobby.players', { count: 2 })).toBe(
			translator('es')('lobby.players', { count: 2 }),
		);
	});

	it('names the other games for it, in the language on screen as it switches', async () => {
		const { quiz, launched, setLocale } = setUp();
		launched.attach(target());
		await settled();
		const { games } = quiz.lobbies[0]?.context ?? expect.unreachable();
		const rounds = () => games?.rounds.map((round) => [round.id, round.name(), round.line()]);
		expect(games?.name('quiz')).toBe('Trivia night');
		expect(games?.name('rate')).toBeNull();
		expect(rounds()).toEqual([['quiz', 'Trivia night', 'Answer fast']]);
		setLocale('es');
		expect(games?.name('quiz')).toBe('[es] Trivia night');
		expect(rounds()).toEqual([['quiz', '[es] Trivia night', '[es] Answer fast']]);
	});

	it('sends its actions to the room, and gives it how they went', async () => {
		const { quiz, stay, launched } = setUp();
		launched.attach(target());
		await settled();
		const pick = selectGame('quiz');
		await expect(quiz.lobbies[0]?.context.act(pick)).resolves.toBe(stay.done);
		expect(stay.acted).toEqual([pick]);
	});

	it('gives it the stay’s clock, the server’s, which its countdown to a public room’s start runs on', async () => {
		const { quiz, launched } = setUp();
		launched.attach(target());
		await settled();
		expect(quiz.lobbies[0]?.context.clock?.now()).toBe(NOW);
	});

	it('follows the room, and keeps it as it last was while the room opens again', async () => {
		const { quiz, stay, launched } = setUp();
		launched.attach(target());
		await settled();
		const picked = roomWith({ seq: 8, selectedGame: { id: 'quiz', options: { rounds: 5 } } });
		stay.set({ phase: 'in', room: picked });
		stay.set({ phase: 'reconnecting', room: picked });
		stay.set({ phase: 'connecting' });
		const seen = quiz.lobbies[0]?.seen ?? [];
		expect(seen.map((lobby) => lobby.selected)).toEqual([
			{ id: 'quiz', options: { rounds: 3 } },
			{ id: 'quiz', options: { rounds: 5 } },
		]);
	});

	it('takes it away as the place lets it go, and gives it nothing more', async () => {
		const { quiz, stay, launched } = setUp();
		const detach = launched.attach(target());
		await settled();
		detach();
		stay.set({ phase: 'in', room: roomWith({ seq: 8 }) });
		expect(quiz.lobbies[0]?.unmounted).toBe(true);
		expect(quiz.lobbies[0]?.seen).toHaveLength(1);
	});

	it('loads the game only once a place shows it, and again on "Try again" after it failed', async () => {
		let attempts = 0;
		const { quiz, launched } = setUp({
			loads: (module) =>
				++attempts === 1 ? Promise.reject(new Error('offline')) : Promise.resolve(module),
		});
		await settled();
		expect(attempts).toBe(0);
		launched.attach(target());
		await settled();
		expect(launched.state).toBe('failed');
		launched.retry();
		expect(launched.state).toBe('loading');
		await settled();
		expect(launched.state).toBe('shown');
		expect(quiz.lobbies).toHaveLength(1);
	});

	it('says a new version is ready where a newer build took the game’s module away, and loads nothing again on "Try again"', async () => {
		let attempts = 0;
		const { quiz, launched } = setUp({
			newer: true,
			loads: () => {
				attempts += 1;
				return Promise.reject(new TypeError('Failed to fetch dynamically imported module'));
			},
		});
		launched.attach(target());
		await settled();
		expect(launched.state).toBe('outdated');
		launched.retry();
		expect(launched.state).toBe('outdated');
		expect(attempts).toBe(1);
		expect(quiz.lobbies).toHaveLength(0);
	});

	it('says a lobby that failed to mount failed, and reports why', async () => {
		const { launched, reported } = setUp({ failing: true });
		launched.attach(target());
		await settled();
		expect(launched.state).toBe('failed');
		expect(reported).toEqual([new Error('broken')]);
	});
});

describe('Back in a game’s lobby', () => {
	it('goes to the last layer of the lobby that claimed it, until it gives it up', async () => {
		const { quiz, launched, back } = setUp();
		launched.attach(target());
		await settled();
		const { claimBack } = quiz.lobbies[0]?.context ?? expect.unreachable();
		expect(back.back()).toBe(false);
		const taken: string[] = [];
		const giveUp = claimBack(() => taken.push('rules'));
		claimBack(() => taken.push('menu'))();
		expect(back.back()).toBe(true);
		expect(taken).toEqual(['rules']);
		giveUp();
		expect(back.back()).toBe(false);
	});
});

describe('Start’s keys in a game’s lobby', () => {
	it('go to the last Start that claimed them, until it gives them up', async () => {
		const { quiz, launched, start } = setUp();
		launched.attach(target());
		await settled();
		const { claimStart } = quiz.lobbies[0]?.context ?? expect.unreachable();
		expect(start.press()).toBe(false);
		const started: string[] = [];
		const giveUp = claimStart?.(() => started.push('start')) ?? expect.unreachable();
		expect(start.press()).toBe(true);
		expect(started).toEqual(['start']);
		giveUp();
		expect(start.press()).toBe(false);
		expect(started).toEqual(['start']);
	});
});

describe('the game’s picture in its lobby', () => {
	it('is drawn by the place, for the game launched, where the lobby asks, until it lets it go', async () => {
		const drawn: string[] = [];
		const { quiz, game, launched } = setUp({
			picture: (shown, where) => {
				drawn.push(`${shown.id} in ${where.id}`);
				return () => drawn.push(`${shown.id} gone`);
			},
		});
		launched.attach(target());
		await settled();
		const { picture } = quiz.lobbies[0]?.context ?? expect.unreachable();
		const stop = picture?.({ id: 'hero' } as HTMLElement) ?? expect.unreachable();
		expect(drawn).toEqual([`${game.id} in hero`]);
		stop();
		expect(drawn).toEqual([`${game.id} in hero`, `${game.id} gone`]);
	});

	it('is none where the place draws none', async () => {
		const { quiz, launched } = setUp();
		launched.attach(target());
		await settled();
		expect(quiz.lobbies[0]?.context.picture).toBeUndefined();
	});
});

describe('inviting friends from the lobby', () => {
	it('is the place’s invite, saying how it went', async () => {
		const { quiz, launched } = setUp({ invite: () => Promise.resolve('Copied') });
		launched.attach(target());
		await settled();
		const { invite } = quiz.lobbies[0]?.context ?? expect.unreachable();
		await expect(invite?.()).resolves.toBe('Copied');
	});

	it('is none where the place can’t invite', async () => {
		const { quiz, launched } = setUp();
		launched.attach(target());
		await settled();
		expect(quiz.lobbies[0]?.context.invite).toBeUndefined();
	});
});

describe('the way to a public room in another language from the lobby', () => {
	/** Whether it's offered, which the test switches, and where it took the player. */
	function fakeElsewhere(offered: boolean) {
		const runs = new Set<(offered: boolean) => void>();
		const went: string[] = [];
		const elsewhere: LobbyElsewhere = {
			offered: {
				subscribe(run) {
					runs.add(run);
					run(offered);
					return () => void runs.delete(run);
				},
			},
			go: (locale) => {
				went.push(locale);
				return Promise.resolve(undefined);
			},
		};
		return {
			elsewhere,
			went,
			runs,
			set(now: boolean) {
				offered = now;
				for (const run of [...runs]) run(offered);
			},
		};
	}

	it('follows whether it’s offered, as streamer mode turns, while the lobby shows', async () => {
		const way = fakeElsewhere(true);
		const { quiz, launched } = setUp({
			elsewhere: way.elsewhere,
			room: roomWith({ public: true }),
		});
		const detach = launched.attach(target());
		await settled();
		const seen = () => quiz.lobbies[0]?.seen.map((lobby) => lobby.goToLocale !== undefined);
		expect(seen()).toEqual([true]);
		quiz.lobbies[0]?.seen[0]?.goToLocale?.('es');
		expect(way.went).toEqual(['es']);
		way.set(false);
		way.set(true);
		expect(seen()).toEqual([true, false, true]);
		detach();
		expect(way.runs.size).toBe(0);
	});

	it('is none in a room that isn’t public, offered or not', async () => {
		const way = fakeElsewhere(true);
		const { quiz, launched } = setUp({ elsewhere: way.elsewhere });
		launched.attach(target());
		await settled();
		expect(quiz.lobbies[0]?.seen.at(-1)).not.toHaveProperty('goToLocale');
	});
});

describe('who arrived while a public room counts down, in the lobby', () => {
	/** Who arrived, as the app says it, which the test changes. */
	function fakeArrivals() {
		const runs = new Set<(now: { readonly arrived?: string } | null) => void>();
		return {
			arrivals: {
				subscribe(run: (now: { readonly arrived?: string } | null) => void) {
					runs.add(run);
					run(null);
					return () => void runs.delete(run);
				},
			},
			runs,
			set(now: { readonly arrived?: string } | null) {
				for (const run of [...runs]) run(now);
			},
		};
	}

	it('follows who the app says arrived, while the lobby shows', async () => {
		const told = fakeArrivals();
		const { quiz, launched } = setUp({
			arrivals: told.arrivals,
			room: roomWith({ public: true, hostId: null, startAt: NOW + 20_000 }),
		});
		const detach = launched.attach(target());
		await settled();
		const seen = () => quiz.lobbies[0]?.seen.map((lobby) => lobby.arrived);
		expect(seen()).toEqual([undefined]);
		told.set({ arrived: 'Beto' });
		told.set({ arrived: 'Beto' });
		told.set({});
		expect(seen()).toEqual([undefined, 'Beto', undefined]);
		detach();
		expect(told.runs.size).toBe(0);
	});
});
