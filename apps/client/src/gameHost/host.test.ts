import {
	translator,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
	type Timers,
} from '@partydita/core';
import type {
	FamilyCard,
	GameContext,
	GameModule,
	GameName,
	GameSnapshot,
	RoundsContext,
	RoundsModule,
	StripMoment,
} from '@partydita/game-kit';
import type { TableId } from '@partydita/plaza';
import {
	AUDIENCE_SEAT,
	GAME_OVER_PHASE,
	openAwards,
	playAgain,
	type Action,
	type GameId,
	type GameState,
	type PlayerRole,
	type RoomPlayer,
	type RoomRef,
	type ServerMessage,
} from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { MOVE_MS } from '../move';
import type { RoomsState } from '../rooms';
import { createSecretGames } from '../secretGames';
import { createStreamerMode } from '../streamerMode';
import { EXIT_LIMIT_MS } from './exit';
import { fakeCard } from './fakeCard';
import { createGameHost, type CueDrawer, type HostState, type SharedGame } from './host';
import { gameMemories, kitMemory } from './memory';
import { MARGIN_MS, planMoment, SHORTEST_MS } from './moment';
import type { GameRegistry } from './registry';
import type { RoundNote } from './rounds';
import { createStore } from './store';

const ROOM: RoomRef = { roomId: 'b7'.repeat(32), code: 'KMRT' };

/** A table other than the game's, as an older app's. */
const ELSEWHERE = 'impostor' as TableId;

/** The game's name, which the host doesn't show. */
const NAME: GameName = { en: 'A game', es: '[es] A game', pt: '[pt] A game' };

const IMPOSTOR: GameState = {
	id: 'impostor',
	phase: 'role_reveal',
	deadline: 90_000,
	view: { round: 1 },
};

const member = (id: string, role: PlayerRole = 'player'): RoomPlayer => ({
	id,
	name: id.toUpperCase(),
	role,
	platform: id.startsWith('@bot') ? 'bot' : 'web',
	avatar: null,
	character: null,
	level: 1,
});

interface RoomOptions {
	readonly game?: GameState | null;
	readonly players?: readonly RoomPlayer[];
	readonly private?: unknown;
	readonly step?: number;
	/** The player is in the room's audience, rather than one of its members. */
	readonly audience?: true;
	/** The room's night so far, as at its start when left out. */
	readonly session?: RoomSnapshot['view']['session'];
}

/** The room as the connection keeps it: Ana, Beto (the player) and Cata, with `game` running. */
function roomWith({
	game = IMPOSTOR,
	players = [member('ana'), member('beto'), member('cata')],
	private: own = { role: 'civilian' },
	step = 3,
	audience,
	session = { played: 0, since: null, awardsFrom: 5 },
}: RoomOptions = {}): RoomSnapshot {
	return {
		you: 'beto',
		seq: step,
		view: {
			id: 'room-1',
			code: ROOM.code,
			seq: step,
			step,
			hostId: 'ana',
			contentLocale: 'en',
			players,
			selectedGame: null,
			game,
			lastResult: null,
			session,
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
		private: own,
		online: players.map(({ id }) => id),
		...(audience ? { audience: { points: 0 } } : {}),
	};
}

/** A room connection that the test moves from one state to the next, and that records actions. */
function fakeConnection() {
	let state: RoomConnectionState = { phase: 'connecting' };
	const runs = new Set<(state: RoomConnectionState) => void>();
	const listeners = new Set<(message: ServerMessage) => void>();
	const acted: unknown[] = [];
	const connection: RoomConnection = {
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		get state() {
			return state;
		},
		walks: new Map(),
		onMessage(listener) {
			const entry = (message: ServerMessage): void => listener(message);
			listeners.add(entry);
			return () => void listeners.delete(entry);
		},
		send: () => false,
		act(action, options) {
			acted.push([action, options]);
			return Promise.resolve({ ok: true, answer: { t: 'ack', cid: 'c1' } });
		},
		clock: { now: () => 1_234 },
		walk: () => false,
		moment: () => false,
		toys: null,
		checkNow() {},
		join() {},
		retry() {},
		leave() {},
	};
	const set = (next: RoomConnectionState): void => {
		state = next;
		for (const run of [...runs]) run(state);
	};
	return {
		connection,
		acted,
		in: (room: RoomSnapshot) => set({ phase: 'in', room }),
		reconnecting: (room: RoomSnapshot) => set({ phase: 'reconnecting', room }),
		out: () => set({ phase: 'out', exit: { why: 'gone' } }),
		/** Another device took the room over, and the pause's press opens it again. */
		stopped: () => {
			set({ phase: 'out', exit: { why: 'closed', reason: 'replaced', code: 4009 } });
			set({ phase: 'connecting' });
		},
		/** The room's news, after the room took it in. */
		hear: (message: ServerMessage) => {
			for (const listener of [...listeners]) listener(message);
		},
	};
}

/** The room's news that a game started. */
const GAME_STARTED: ServerMessage = {
	t: 'fx',
	cid: null,
	by: 'ana',
	events: [{ type: 'game_started', data: { gameId: 'impostor', players: ['ana', 'beto'] } }],
};

/** The rooms' state, which the test sets. */
function fakeRooms() {
	const runs = new Set<(state: RoomsState) => void>();
	let state: RoomsState = { kind: 'finding', way: 'mine' };
	return {
		subscribe(run: (state: RoomsState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		set(next: RoomsState) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/**
 * An element as the host uses one: made by the stage's document, put in it and taken out, and faded
 * in, on a page whose player asks for no less motion.
 */
interface FakeElement {
	className: string;
	removed: boolean;
	hidden?: boolean;
	parent?: FakeStage;
	readonly ownerDocument: {
		readonly defaultView: { matchMedia(query: string): { matches: boolean } };
	};
	animate(): object;
	remove(): void;
}

interface FakeStage {
	readonly children: FakeElement[];
	readonly ownerDocument: { createElement(tag: string): FakeElement };
	append(element: FakeElement): void;
}

function fakeStage(): FakeStage {
	const stage: FakeStage = {
		children: [],
		ownerDocument: {
			createElement: () => ({
				className: '',
				removed: false,
				ownerDocument: { defaultView: { matchMedia: () => ({ matches: false }) } },
				animate: () => ({}),
				remove() {
					this.removed = true;
					if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
				},
			}),
		},
		append(element) {
			element.parent?.children.splice(element.parent.children.indexOf(element), 1);
			element.parent = stage;
			stage.children.push(element);
		},
	};
	return stage;
}

const asElement = (stage: FakeStage): HTMLElement => stage as unknown as HTMLElement;

/**
 * The tiny game the host is tested with, which only records what it's given: never in the build.
 * Its exit plays until the test says it's over. Its greeting tells its texts from another's.
 */
function fakeGame(id: GameId = 'impostor', hello = 'Hello') {
	const mounts: { readonly target: FakeElement; readonly context: GameContext }[] = [];
	const exits: (() => void)[] = [];
	let unmounted = 0;
	const module: GameModule = {
		id,
		texts: {
			en: { greeting: `${hello}, {name}`, points: '{points} points' },
			es: { greeting: `[es] ${hello}, {name}`, points: '[es] {points} points' },
			pt: { greeting: `[pt] ${hello}, {name}`, points: '[pt] {points} points' },
		},
		mountLobby: () => ({ unmount() {} }),
		mount(target, context) {
			mounts.push({ target: target as unknown as FakeElement, context });
			return {
				unmount() {
					unmounted += 1;
					return new Promise<void>((resolve) => exits.push(resolve));
				},
			};
		},
	};
	return {
		module,
		mounts,
		/** Ends every exit that plays. */
		exit: () => exits.splice(0).forEach((done) => done()),
		unmounted: () => unmounted,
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
		pending: () => due.size,
		advance(ms: number) {
			now += ms;
			for (const [id, timer] of [...due]) {
				if (timer.at > now) continue;
				due.delete(id);
				timer.run();
			}
		},
	};
}

const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** A plaza that only records the cues it's asked to draw. */
function fakeDrawer() {
	const drawn: unknown[] = [];
	const drawer: CueDrawer = {
		setCues: (cues) => void drawn.push(['cues', cues]),
		react: (ids, reaction) => void drawn.push(['react', ids, reaction]),
		stunt: (stunt, within, until) => {
			drawn.push(until === undefined ? ['stunt', stunt, within] : ['stunt', stunt, within, until]);
			return () => void drawn.push(['stuntEnded', stunt.stunt]);
		},
		endReactions: () => void drawn.push(['endReactions']),
		closeUp: (id) => void drawn.push(['closeUp', id]),
	};
	return { drawer, drawn };
}

function setUp(registryOf?: (game: ReturnType<typeof fakeGame>) => GameRegistry) {
	const game = fakeGame();
	const loads: { resolve: (module: GameModule) => void; reject: (error: unknown) => void }[] = [];
	const registry: GameRegistry = registryOf?.(game) ?? {
		impostor: {
			load: () => new Promise((resolve, reject) => loads.push({ resolve, reject })),
			name: NAME,
			card: fakeCard(),
			available: true,
		},
	};
	const rooms = fakeRooms();
	const clock = fakeTimers();
	let locale: Locale = 'en';
	let ends = 0;
	let reduced = false;
	const reported: unknown[] = [];
	// What the page's sound is asked to fetch and play, each with its own gain where it has one.
	const sounds: { readonly loaded: string[]; readonly played: string[] } = {
		loaded: [],
		played: [],
	};
	const kept = new Map<string, string>();
	const storage = {
		available: true,
		get: (key: string) => kept.get(key),
		set: (key: string, value: string) => Boolean(kept.set(key, value)),
	} as const;
	// What the app says in each round's place, as it changes, while it's drawn there.
	const notes: { readonly said: RoundNote[]; drawn: boolean; readonly retry: () => void }[] = [];
	let missingRounds = 0;
	// Whether the version watch finds a newer build out, as a check it's asked for answers.
	let newer = false;
	// What the app was asked to share, in order.
	const shared: SharedGame[] = [];
	// The app's family card, as it offers it.
	const family: FamilyCard = Object.assign(createStore(false), { go() {}, close() {} });
	const streamerMode = createStreamerMode(storage);
	const secretGames = createSecretGames(storage);
	const host = createGameHost({
		rooms,
		registry,
		memory: gameMemories(storage),
		kitMemory: kitMemory(storage),
		streamerMode,
		secretGames,
		locale: () => locale,
		// The app's translation in the language on screen, which game-kit's texts follow.
		kit: (key, ...args) => translator(locale)(key, ...args),
		timers: clock.timers,
		onEnd: () => (ends += 1),
		report: (error) => void reported.push(error),
		reducedMotion: () => reduced,
		sound: {
			load: (urls) => void sounds.loaded.push(...urls),
			play: (url, gain) => void sounds.played.push(gain === undefined ? url : `${url} at ${gain}`),
			playNow: (url, _gain, rate) =>
				void sounds.played.push(rate === undefined ? `${url} at once` : `${url} at once, ×${rate}`),
		},
		// Its wait over as soon as a round's game came, as with nothing drawn there.
		roundNotes(_place, note, retry, show) {
			const shown = { said: [] as RoundNote[], drawn: true, retry };
			notes.push(shown);
			const stop = note.subscribe((now) => {
				shown.said.push(now);
				if (now === 'came') show();
			});
			return () => {
				stop();
				shown.drawn = false;
			};
		},
		onMissingRound: () => void (missingRounds += 1),
		share: (game) => void shared.push(game),
		family,
		version: { checkNow: () => Promise.resolve(newer) },
	});
	const states: HostState[] = [];
	host.subscribe((state) => states.push(state));
	const stage = fakeStage();
	host.attach(asElement(stage));
	/** The player gets into the room. */
	const enter = () => {
		const stay = fakeConnection();
		rooms.set({ kind: 'room', room: ROOM, way: 'code', connection: stay.connection });
		return stay;
	};
	/** The game's module comes in. */
	const loaded = async () => {
		loads.shift()?.resolve(game.module);
		await settled();
	};
	return {
		host,
		game,
		loads,
		rooms,
		clock,
		states,
		/** A newer build is out from now on, as the version watch will answer. */
		newerOut: () => void (newer = true),
		stage,
		enter,
		loaded,
		reported,
		sounds,
		kept,
		notes,
		streamerMode,
		secretGames,
		missingRounds: () => missingRounds,
		shared,
		family,
		ends: () => ends,
		setLocale: (next: Locale) => void (locale = next),
		setReducedMotion: (on: boolean) => void (reduced = on),
	};
}

/** The game the host mounted last, which the test expects there. */
function mountedOf({ game }: { game: ReturnType<typeof fakeGame> }) {
	const mounted = game.mounts.at(-1);
	if (!mounted) throw new Error('No game mounted');
	return mounted;
}

describe('createGameHost: loading and mounting', () => {
	it('loads nothing and shows nothing until a game it has starts', () => {
		const { host, loads, enter } = setUp();
		const stay = enter();
		stay.in(roomWith({ game: null }));
		expect(loads).toHaveLength(0);
		expect(host.state).toEqual({ kind: 'none' });
	});

	it('loads the game’s module as the game starts, and mounts it in the stage once it’s in', async () => {
		const { host, game, loads, stage, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith({ game: null }));
		stay.in(roomWith());
		expect(loads).toHaveLength(1);
		expect(host.state).toEqual({ kind: 'loading', table: 'games' });
		expect(game.mounts).toHaveLength(0);
		await loaded();
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
		expect(game.mounts).toHaveLength(1);
		expect(stage.children).toEqual([mountedOf({ game }).target]);
	});

	it('mounts a game already running as the player comes into the room', async () => {
		const { game, enter, loaded } = setUp();
		enter().in(roomWith());
		await loaded();
		expect(game.mounts).toHaveLength(1);
	});

	it('says a module that came in while no stage showed it came, and mounts it once there is one', async () => {
		const { host, game, enter, loaded } = setUp();
		const stage = fakeStage();
		const release = host.attach(asElement(stage));
		release();
		const later = fakeStage();
		enter().in(roomWith());
		expect(host.state).toEqual({ kind: 'loading', table: 'games' });
		await loaded();
		// No longer loading, so that the screen's wait for it ends, and gives it the stage that shows it.
		expect(host.state).toEqual({ kind: 'came', table: 'games' });
		expect(game.mounts).toHaveLength(0);
		host.attach(asElement(later));
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
		expect(game.mounts).toHaveLength(1);
		expect(later.children).toEqual([mountedOf({ game }).target]);
	});

	it('says the game came, its module in already, as the player moves to the audience while no stage shows it', async () => {
		const { host, game, stage, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		host.attach(asElement(stage))();
		stay.in(roomWith({ audience: true, private: null }));
		expect(game.unmounted()).toBe(1);
		expect(host.state).toEqual({ kind: 'came', table: 'games' });
		expect(game.mounts).toHaveLength(1);
		host.attach(asElement(stage));
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
		expect(game.mounts).toHaveLength(2);
		expect(mountedOf({ game }).context.room.state).toMatchObject({ inAudience: true });
	});

	it('moves a mounted game, as it is, into a new stage', async () => {
		const { host, game, stage, enter, loaded } = setUp();
		enter().in(roomWith());
		await loaded();
		const next = fakeStage();
		host.attach(asElement(next));
		expect(stage.children).toEqual([]);
		expect(next.children).toEqual([mountedOf({ game }).target]);
		expect(game.mounts).toHaveLength(1);
	});

	it('says a module that failed to load failed, and loads it again on a press', async () => {
		const { host, game, loads, enter, loaded } = setUp();
		enter().in(roomWith());
		loads.shift()?.reject(new Error('offline'));
		await settled();
		expect(host.state).toEqual({ kind: 'failed', table: 'games' });
		host.retry();
		expect(host.state).toEqual({ kind: 'loading', table: 'games' });
		expect(loads).toHaveLength(1);
		await loaded();
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
		expect(game.mounts).toHaveLength(1);
	});

	it('says a new version is ready where a newer build took the module away, and loads nothing again on a press', async () => {
		const { host, game, loads, enter, newerOut } = setUp();
		newerOut();
		enter().in(roomWith());
		loads.shift()?.reject(new TypeError('Failed to fetch dynamically imported module'));
		await settled();
		expect(host.state).toEqual({ kind: 'outdated', table: 'games' });
		host.retry();
		expect(host.state).toEqual({ kind: 'outdated', table: 'games' });
		expect(loads).toHaveLength(0);
		expect(game.mounts).toHaveLength(0);
	});

	it('loads nothing again on a press while nothing failed', async () => {
		const { host, loads, enter, loaded } = setUp();
		enter().in(roomWith());
		host.retry();
		expect(loads).toHaveLength(1);
		await loaded();
		host.retry();
		expect(loads).toHaveLength(0);
	});

	it('never mounts a game that ended before its module came in', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		stay.in(roomWith({ game: null }));
		await loaded();
		expect(game.mounts).toHaveLength(0);
		expect(host.state).toEqual({ kind: 'none' });
	});
});

describe('createGameHost: from the room’s audience', () => {
	it('mounts the game with the seat as the player, its private view and the room’s audience, until it ends', async () => {
		const { host, game, stage, enter, loaded } = setUp();
		const stay = enter();
		const seat = { hand: ['7h', 'Kd'] };
		stay.in(roomWith({ audience: true, private: seat }));
		await loaded();
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
		const { context, target } = mountedOf({ game });
		expect(stage.children).toEqual([target]);
		expect(context.room.state).toMatchObject({
			you: AUDIENCE_SEAT,
			inAudience: true,
			private: seat,
			crowd: { count: 0, top: [], last: null },
		});
		stay.in(roomWith({ audience: true, private: seat, game: { ...IMPOSTOR, phase: 'vote' } }));
		expect(context.room.state).toMatchObject({ phase: 'vote', you: AUDIENCE_SEAT });
		expect(game.mounts).toHaveLength(1);
		stay.in(roomWith({ audience: true, game: null }));
		expect(game.unmounted()).toBe(1);
		expect(host.state).toEqual({ kind: 'ending', table: 'games' });
	});

	it('sends the audience’s moves on the stay, as a member’s', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith({ audience: true }));
		await loaded();
		const { context } = mountedOf({ game });
		const vote: Action<'stale'> = {
			type: 'game.cast_vote',
			payload: { round: 1, target: 'ana' },
			errors: [],
		};
		await expect(context.act(vote, { atStep: 3 })).resolves.toMatchObject({ ok: true });
		expect(stay.acted).toEqual([[vote, { atStep: 3 }]]);
	});

	it('never shows the audience’s game a strip, which has no seat for them', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith({ audience: true }));
		await loaded();
		const { context } = mountedOf({ game });
		host.showStrip({ fromLeft: [1, 0, 2], cues: fakeDrawer().drawer });
		expect(context.strip.state).toEqual({ shown: false, atTable: [] });
		stay.in(roomWith({ audience: true, step: 4 }));
		expect(context.strip.state).toEqual({ shown: false, atTable: [] });
	});

	it('mounts the game anew as the player moves to the audience mid-game, which goes on as it started', async () => {
		const { host, game, enter, loaded, ends } = setUp();
		const stay = enter();
		stay.in(roomWith({ game: null }));
		stay.hear(GAME_STARTED);
		stay.in(roomWith());
		await loaded();
		const member = mountedOf({ game });
		expect(member.context.room.state).toMatchObject({ you: 'beto', started: true });
		stay.in(roomWith({ audience: true, private: null }));
		expect(game.unmounted()).toBe(1);
		// Its module is in already.
		expect(game.mounts).toHaveLength(2);
		const watching = mountedOf({ game });
		expect(watching.context).not.toBe(member.context);
		expect(watching.context.room.state).toMatchObject({
			you: AUDIENCE_SEAT,
			inAudience: true,
			private: null,
			started: true,
		});
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
		// The game didn't end: no version check.
		expect(ends()).toBe(0);
	});

	it('mounts the same game anew as the room starts it again from its podium, the one there going at once, out of sight', async () => {
		const { host, game, stage, enter, loaded, ends } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		stay.in(roomWith({ game: { ...IMPOSTOR, phase: GAME_OVER_PHASE }, step: 6 }));
		const podium = mountedOf({ game });
		expect(game.mounts).toHaveLength(1);
		stay.in(roomWith({ step: 7 }));
		expect(game.unmounted()).toBe(1);
		expect(podium.target.hidden).toBe(true);
		// Its module is in already.
		expect(game.mounts).toHaveLength(2);
		const again = mountedOf({ game });
		expect(again.context).not.toBe(podium.context);
		expect(again.target.hidden).toBeUndefined();
		expect(again.context.room.state).toMatchObject({
			phase: 'role_reveal',
			step: 7,
			started: true,
		});
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
		// The game at its podium ended.
		expect(ends()).toBe(1);
		game.exit();
		await settled();
		expect(podium.target.removed).toBe(true);
		expect(stage.children).toEqual([again.target]);
	});

	it('keeps the game at its podium mounted as the room changes there', async () => {
		const { game, enter, loaded, ends } = setUp();
		const stay = enter();
		stay.in(roomWith({ game: { ...IMPOSTOR, phase: GAME_OVER_PHASE } }));
		await loaded();
		stay.in(roomWith({ game: { ...IMPOSTOR, phase: GAME_OVER_PHASE }, step: 4 }));
		expect(game.mounts).toHaveLength(1);
		expect(game.unmounted()).toBe(0);
		expect(ends()).toBe(0);
	});
});

describe('createGameHost: while the game runs', () => {
	it('keeps the game mounted through the room’s changes, giving it each snapshot', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const seen: unknown[] = [];
		context.room.subscribe((room) => seen.push(room.phase));
		stay.in(roomWith({ game: { ...IMPOSTOR, phase: 'clues' }, step: 4 }));
		expect(game.mounts).toHaveLength(1);
		expect(seen).toEqual(['role_reveal', 'clues']);
		expect(context.room.state).toMatchObject({ phase: 'clues', step: 4, live: true });
	});

	it('keeps the game mounted while the room reconnects, its room as it last was', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		stay.reconnecting(roomWith());
		expect(context.room.state.live).toBe(false);
		stay.in(roomWith({ step: 5 }));
		expect(context.room.state).toMatchObject({ live: true, step: 5 });
		expect(game.mounts).toHaveLength(1);
		expect(game.unmounted()).toBe(0);
	});

	it('gives the game its actions on the stay, with the step the player acted on', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const action: Action<'stale'> = { type: 'game.ack_role', payload: { round: 1 }, errors: [] };
		await expect(context.act(action, { atStep: 3 })).resolves.toMatchObject({ ok: true });
		expect(stay.acted).toEqual([[action, { atStep: 3 }]]);
		expect(context.clock.now()).toBe(1_234);
	});

	it('gives the game its own texts in the language on screen, as it switches', async () => {
		const { game, enter, loaded, setLocale } = setUp();
		enter().in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		expect(context.t('greeting', { name: 'Ana' })).toBe('Hello, Ana');
		setLocale('es');
		expect(context.t('greeting', { name: 'Ana' })).toBe('[es] Hello, Ana');
		expect(context.t('points', { points: 1500 })).toBe(
			`[es] ${(1500).toLocaleString('es')} points`,
		);
	});

	it('gives the game game-kit’s texts in the language on screen, as it switches', async () => {
		const { game, enter, loaded, setLocale } = setUp();
		enter().in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		expect(context.kit('kit.scores')).toBe(translator('en')('kit.scores'));
		setLocale('es');
		expect(context.kit('kit.scores')).toBe(translator('es')('kit.scores'));
	});

	it('names the other games for the game, in the language on screen as it switches', async () => {
		const { game, enter, setLocale } = setUp(({ module }) => ({
			impostor: {
				name: NAME,
				card: fakeCard(),
				load: () => Promise.resolve(module),
				available: true,
			},
			quiz: {
				name: { en: 'Trivia night', es: '[es] Trivia night', pt: '[pt] Trivia night' },
				card: fakeCard(),
				wheel: { en: 'Answer fast', es: '[es] Answer fast', pt: '[pt] Answer fast' },
				// Never loaded to name it.
				load: () => Promise.reject(new Error('loaded')),
				available: true,
			},
		}));
		enter().in(roomWith());
		await settled();
		const { games } = mountedOf({ game }).context;
		const rounds = () => games?.rounds.map((round) => [round.id, round.name(), round.line()]);
		expect(games?.name('quiz')).toBe('Trivia night');
		expect(games?.name('impostor')).toBe('A game');
		expect(games?.name('a_newer_game')).toBeNull();
		expect(rounds()).toEqual([['quiz', 'Trivia night', 'Answer fast']]);
		setLocale('es');
		expect(games?.name('quiz')).toBe('[es] Trivia night');
		expect(rounds()).toEqual([['quiz', '[es] Trivia night', '[es] Answer fast']]);
	});

	it('tells the game who the strip shows at its table, from left to right, while it shows', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		expect(context.strip.state).toEqual({ shown: false, atTable: [] });
		// The table's seats from left to right: Ana sits in 0, Beto in 1 and Cata in 2.
		host.showStrip({ fromLeft: [3, 1, 0, 2], cues: fakeDrawer().drawer });
		expect(context.strip.state).toEqual({ shown: true, atTable: ['beto', 'ana', 'cata'] });
		stay.in(roomWith({ players: [member('beto'), member('cata')] }));
		expect(context.strip.state).toEqual({ shown: true, atTable: ['cata', 'beto'] });
		host.showStrip(null);
		expect(context.strip.state).toEqual({ shown: false, atTable: [] });
	});

	it("keeps the game's cues, and draws them while the strip shows", async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const none = { pointing: {}, turn: null };
		// Asked before the strip shows, they're kept, and a moment is gone.
		context.strip.point({ ana: 'cata' });
		context.strip.react(['ana'], 'suspicion');
		const first = fakeDrawer();
		host.showStrip({ fromLeft: [1, 0, 2], cues: first.drawer });
		expect(first.drawn).toEqual([['cues', { pointing: { ana: 'cata' }, turn: null }]]);
		// The same again draws nothing; a change does, and so does a moment.
		context.strip.point({ ana: 'cata' });
		context.strip.turn('beto');
		context.strip.react(['ana', 'cata'], 'surprise');
		expect(first.drawn.slice(1)).toEqual([
			['cues', { pointing: { ana: 'cata' }, turn: 'beto' }],
			['react', ['ana', 'cata'], 'surprise'],
		]);
		// The same strip shown again draws nothing; hidden, it's cleared, its reactions ended.
		host.showStrip({ fromLeft: [1, 0, 2], cues: first.drawer });
		expect(first.drawn).toHaveLength(3);
		host.showStrip(null);
		expect(first.drawn.slice(3)).toEqual([['cues', none], ['endReactions']]);
		context.strip.point({});
		context.strip.react(['beto'], 'joy');
		expect(first.drawn).toHaveLength(5);
		// Shown again, as the strip of another plaza, it draws the cues as they are now.
		const second = fakeDrawer();
		host.showStrip({ fromLeft: [1, 0, 2], cues: second.drawer });
		expect(second.drawn).toEqual([['cues', { pointing: {}, turn: 'beto' }]]);
		// The game's end clears them and ends the reactions, and the game that ended asks for nothing.
		stay.in(roomWith({ game: null }));
		expect(second.drawn.slice(1)).toEqual([['cues', none], ['endReactions']]);
		context.strip.point({ ana: 'beto' });
		context.strip.react(['ana'], 'joy');
		expect(second.drawn).toHaveLength(3);
	});

	it('plays a stunt the game asks for while the strip shows, a moment, and nothing once it ended', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const scorched = { stunt: 'scorched', ids: ['ana', 'cata'] } as const;
		// Asked before the strip shows, it's gone, as a reaction is.
		context.strip.stunt?.(scorched);
		const drawer = fakeDrawer();
		host.showStrip({ fromLeft: [1, 0, 2], cues: drawer.drawer });
		expect(drawer.drawn).toEqual([['cues', { pointing: {}, turn: null }]]);
		// In a reaction's time, which the plaza gives it when the cue says none.
		context.strip.stunt?.(scorched);
		expect(drawer.drawn.slice(1)).toEqual([['stunt', scorched, undefined]]);
		// The game's end ends it with the reactions, and the game that ended asks for nothing.
		stay.in(roomWith({ game: null }));
		expect(drawer.drawn.slice(2)).toEqual([
			['cues', { pointing: {}, turn: null }],
			['endReactions'],
		]);
		context.strip.stunt?.(scorched);
		expect(drawer.drawn).toHaveLength(4);
	});

	it('has a stunt asked with a deadline over by it, less a moment’s margin, and plays none too late', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const drawer = fakeDrawer();
		host.showStrip({ fromLeft: [1, 0, 2], cues: drawer.drawer });
		const struck = { stunt: 'scorched', ids: ['beto'] } as const;
		// The server's clock reads 1,234 ms: 6 s to the deadline, over by it less the margin.
		context.strip.stunt?.(struck, 1_234 + 6_000);
		expect(drawer.drawn.at(-1)).toEqual(['stunt', struck, undefined, (6_000 - MARGIN_MS) / 1000]);
		// With no deadline, a reaction's time, as the plaza gives it.
		context.strip.stunt?.(struck, null);
		expect(drawer.drawn.at(-1)).toEqual(['stunt', struck, undefined]);
		// With less left than a moment's words need, or past it, none.
		const before = drawer.drawn.length;
		context.strip.stunt?.(struck, 1_234 + MARGIN_MS + SHORTEST_MS - 1);
		context.strip.stunt?.(struck, 1_234 - 2_000);
		expect(drawer.drawn).toHaveLength(before);
	});
});

describe('createGameHost: the end', () => {
	it('unmounts the game as it ends, and takes it away once its exit has played', async () => {
		const { host, game, stage, states, enter, loaded, ends } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { target } = mountedOf({ game });
		stay.in(roomWith({ game: null }));
		expect(game.unmounted()).toBe(1);
		expect(host.state).toEqual({ kind: 'ending', table: 'games' });
		expect(target.removed).toBe(false);
		expect(ends()).toBe(1);
		game.exit();
		await settled();
		expect(target.removed).toBe(true);
		expect(stage.children).toEqual([]);
		expect(states.at(-1)).toEqual({ kind: 'none' });
	});

	it('gives a game that ended nothing more of the room', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		stay.in(roomWith({ game: null }));
		stay.in(roomWith({ game: null, step: 9 }));
		expect(context.room.state.phase).toBe('role_reveal');
	});

	it('plays the game’s sounds through the page’s while it runs, and none once it ended', async () => {
		const { game, enter, loaded, sounds } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		context.sound.load(['tick.mp3', 'flip.mp3']);
		context.sound.play('flip.mp3');
		context.sound.play('pop.mp3', 0.45);
		context.sound.playNow?.('tick.mp3');
		context.sound.playNow?.('tick.mp3', undefined, 1.5);
		expect(sounds).toEqual({
			loaded: ['tick.mp3', 'flip.mp3'],
			played: ['flip.mp3', 'pop.mp3 at 0.45', 'tick.mp3 at once', 'tick.mp3 at once, ×1.5'],
		});
		stay.in(roomWith({ game: null }));
		context.sound.play('tick.mp3');
		context.sound.playNow?.('tick.mp3');
		expect(sounds.played).toEqual([
			'flip.mp3',
			'pop.mp3 at 0.45',
			'tick.mp3 at once',
			'tick.mp3 at once, ×1.5',
		]);
	});

	it('unmounts the game when the stay ends, or the player leaves the room', async () => {
		const { game, rooms, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		stay.out();
		expect(game.unmounted()).toBe(1);
		const again = enter();
		again.in(roomWith());
		await loaded();
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(game.unmounted()).toBe(2);
	});

	it('keeps the game as it was under the pause of a stay that stopped, and on once it’s back', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		stay.stopped();
		expect(game.unmounted()).toBe(0);
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
		stay.in(roomWith({ step: 9 }));
		expect(game.mounts).toHaveLength(1);
		expect(context.room.state.step).toBe(9);
	});

	it('gives the game under the pause its room not live, and live again once it’s back in the same step', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const seen: boolean[] = [];
		context.room.subscribe((room) => seen.push(room.live));
		stay.stopped();
		expect(context.room.state).toMatchObject({ live: false, step: 3 });
		stay.in(roomWith());
		expect(context.room.state).toMatchObject({ live: true, step: 3 });
		// Once off as it stops, and on as it's back: what a game does as its room comes back runs once.
		expect(seen.slice(-2)).toEqual([false, true]);
		expect(seen.filter((live) => !live)).toHaveLength(1);
	});

	it('takes a game away whose exit never settles, once the limit has passed', async () => {
		const { host, game, clock, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { target } = mountedOf({ game });
		stay.in(roomWith({ game: null }));
		clock.advance(EXIT_LIMIT_MS - 1);
		expect(target.removed).toBe(false);
		clock.advance(1);
		expect(target.removed).toBe(true);
		expect(host.state).toEqual({ kind: 'none' });
		game.exit();
		await settled();
		expect(clock.pending()).toBe(0);
	});

	it('mounts the next game in a stage of its own, while the last one’s exit plays', async () => {
		const { host, game, stage, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		stay.in(roomWith({ game: null }));
		stay.in(roomWith({ step: 7 }));
		expect(host.state).toEqual({ kind: 'loading', table: 'games' });
		await loaded();
		expect(game.mounts).toHaveLength(2);
		expect(stage.children).toHaveLength(2);
		game.exit();
		await settled();
		expect(stage.children).toEqual([mountedOf({ game }).target]);
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
	});
});

describe('createGameHost: Back', () => {
	it('gives Back at the game’s table to the last layer of the game that claimed it', async () => {
		const { host, game, enter, loaded } = setUp();
		enter().in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const first = vi.fn();
		const second = vi.fn();
		const releaseFirst = context.claimBack(first);
		const releaseSecond = context.claimBack(second);
		expect(host.back('games')).toBe(true);
		expect(second).toHaveBeenCalledTimes(1);
		expect(first).not.toHaveBeenCalled();
		releaseSecond();
		releaseSecond();
		expect(host.back('games')).toBe(true);
		expect(first).toHaveBeenCalledTimes(1);
		releaseFirst();
		expect(host.back('games')).toBe(false);
		expect(first).toHaveBeenCalledTimes(1);
		expect(second).toHaveBeenCalledTimes(1);
	});

	it('leaves Back to the screen while no layer of the game claims it, or with no game', async () => {
		const { host, game, enter, loaded } = setUp();
		expect(host.back('games')).toBe(false);
		enter().in(roomWith());
		expect(host.back('games')).toBe(false);
		await loaded();
		expect(host.back('games')).toBe(false);
		const onBack = vi.fn();
		mountedOf({ game }).context.claimBack(onBack);
		expect(host.back(ELSEWHERE)).toBe(false);
		expect(onBack).not.toHaveBeenCalled();
	});

	it('gives up only one claim of a layer that claimed twice with the same function', async () => {
		const { host, game, enter, loaded } = setUp();
		enter().in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const onBack = vi.fn();
		const release = context.claimBack(onBack);
		context.claimBack(onBack);
		release();
		expect(host.back('games')).toBe(true);
		expect(onBack).toHaveBeenCalledTimes(1);
	});

	it('forgets the claims of a game that ended, while its exit plays and after', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const onBack = vi.fn();
		mountedOf({ game }).context.claimBack(onBack);
		stay.in(roomWith({ game: null }));
		expect(host.back('games')).toBe(false);
		stay.in(roomWith({ step: 7 }));
		await loaded();
		expect(host.back('games')).toBe(false);
		expect(onBack).not.toHaveBeenCalled();
	});
});

describe('createGameHost: the screen’s height', () => {
	it('says the game needs the height while it asks, until it lets go', async () => {
		const { host, game, enter, loaded } = setUp();
		const told: boolean[] = [];
		host.height.subscribe((needs) => told.push(needs));
		enter().in(roomWith());
		await loaded();
		expect(host.height.state).toBe(false);
		const letGo = mountedOf({ game }).context.claimHeight();
		expect(host.height.state).toBe(true);
		letGo();
		expect(host.height.state).toBe(false);
		expect(told).toEqual([false, true, false]);
	});

	it('needs it until every ask lets go, each only its own, however often', async () => {
		const { host, game, enter, loaded } = setUp();
		enter().in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const first = context.claimHeight();
		const second = context.claimHeight();
		first();
		first();
		expect(host.height.state).toBe(true);
		second();
		expect(host.height.state).toBe(false);
		// Asked again after letting go, it needs it again.
		const third = context.claimHeight();
		expect(host.height.state).toBe(true);
		third();
		expect(host.height.state).toBe(false);
	});

	it('lets go of the asks of a game that ended, while its exit plays and after', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		const letGo = context.claimHeight();
		stay.in(roomWith({ game: null }));
		expect(host.height.state).toBe(false);
		// The game, unmounting, asks again and lets go: nothing comes of either.
		context.claimHeight();
		letGo();
		expect(host.height.state).toBe(false);
		// The next game starts with nothing asked, whatever the last one left.
		stay.in(roomWith({ step: 7 }));
		await loaded();
		expect(host.height.state).toBe(false);
		game.exit();
		await settled();
		expect(host.height.state).toBe(false);
	});

	it('lets go of the asks of a game as the stay ends', async () => {
		const { host, game, rooms, enter, loaded } = setUp();
		enter().in(roomWith());
		await loaded();
		mountedOf({ game }).context.claimHeight();
		rooms.set({ kind: 'finding', way: 'mine' });
		expect(host.height.state).toBe(false);
	});
});

describe('createGameHost: a game this app doesn’t have', () => {
	it.each(['tutti_frutti', 'a_newer_game'])(
		'says %s is missing, loads nothing, and the room goes on',
		(id) => {
			const { host, loads, enter } = setUp();
			const stay = enter();
			stay.in(roomWith({ game: { ...IMPOSTOR, id } }));
			expect(host.state).toEqual({ kind: 'missing' });
			expect(loads).toHaveLength(0);
			stay.in(roomWith({ game: null }));
			expect(host.state).toEqual({ kind: 'none' });
		},
	);

	it('lets the game it had go when one it doesn’t have follows', async () => {
		const { host, game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		stay.in(roomWith({ game: { ...IMPOSTOR, id: 'quiz' } }));
		expect(game.unmounted()).toBe(1);
		expect(host.state).toEqual({ kind: 'missing' });
	});
});

describe('createGameHost: a game that fails to mount', () => {
	it('says so, removes what it was given, and reports why', async () => {
		const failing = (game: ReturnType<typeof fakeGame>): GameRegistry => ({
			impostor: {
				name: NAME,
				card: fakeCard(),
				available: true,
				load: () =>
					Promise.resolve({
						...game.module,
						mount() {
							throw new Error('broken');
						},
					}),
			},
		});
		const { host, stage, enter, reported } = setUp(failing);
		enter().in(roomWith());
		await settled();
		expect(host.state).toEqual({ kind: 'failed', table: 'games' });
		expect(stage.children).toEqual([]);
		expect(reported).toEqual([new Error('broken')]);
	});

	it('leaves Back to the screen even if it claimed it before it failed', async () => {
		const onBack = vi.fn();
		const failing = (game: ReturnType<typeof fakeGame>): GameRegistry => ({
			impostor: {
				name: NAME,
				card: fakeCard(),
				available: true,
				load: () =>
					Promise.resolve({
						...game.module,
						mount(_target, context) {
							context.claimBack(onBack);
							throw new Error('broken');
						},
					}),
			},
		});
		const { host, enter } = setUp(failing);
		enter().in(roomWith());
		await settled();
		expect(host.back('games')).toBe(false);
		expect(onBack).not.toHaveBeenCalled();
	});

	it('gives the screen its height back even if it asked for it before it failed', async () => {
		const failing = (game: ReturnType<typeof fakeGame>): GameRegistry => ({
			impostor: {
				name: NAME,
				card: fakeCard(),
				available: true,
				load: () =>
					Promise.resolve({
						...game.module,
						mount(_target, context) {
							context.claimHeight();
							throw new Error('broken');
						},
					}),
			},
		});
		const { host, enter } = setUp(failing);
		enter().in(roomWith());
		await settled();
		expect(host.height.state).toBe(false);
	});
});

describe('createGameHost: the end-of-round moment', () => {
	/** The server's clock as the fake connection keeps it. */
	const NOW = 1_234;
	const moment = (until: number | null): StripMoment => ({
		focus: 'ana',
		title: 'Ana was the impostor!',
		detail: 'The impostor was caught!',
		until,
	});

	/** At the game's table, with the strip over it, and the game mounted. */
	async function atTheTable() {
		const set = setUp();
		const stay = set.enter();
		stay.in(roomWith());
		await set.loaded();
		const strip = fakeDrawer();
		set.host.showGame(true);
		set.host.showStrip({ fromLeft: [1, 0, 2], cues: strip.drawer });
		const { context } = mountedOf(set);
		/** Asks for a moment, and keeps whether it has given the screen back. */
		const ask = (until: number | null) => {
			const out = { back: false };
			void context.strip.moment(moment(until)).then(() => (out.back = true));
			return out;
		};
		return { ...set, stay, strip, context, ask };
	}

	const closeUps = (drawn: readonly unknown[]) =>
		drawn.filter((entry) => Array.isArray(entry) && entry[0] === 'closeUp');

	const stuntsOf = (drawn: readonly unknown[]) =>
		drawn.filter(
			(entry) => Array.isArray(entry) && (entry[0] === 'stunt' || entry[0] === 'stuntEnded'),
		);

	it('plays the moment’s stunts on the strip in its time, and ends them with it, still with less motion', async () => {
		const { host, strip, context, setReducedMotion } = await atTheTable();
		const blown = { stunt: 'blownBack', ids: ['beto', 'cata'] } as const;
		void context.strip.moment({ ...moment(null), stunts: [blown] });
		const plan = planMoment(null, true);
		const lasts = plan?.grow ? MOVE_MS + plan.hold : 0;
		expect(stuntsOf(strip.drawn)).toEqual([['stunt', blown, lasts / 1000]]);
		expect(host.skipMoment()).toBe(true);
		expect(stuntsOf(strip.drawn).at(-1)).toEqual(['stuntEnded', 'blownBack']);
		// With less motion, the card shows, and the stunt plays on the strip for as long.
		setReducedMotion(true);
		void context.strip.moment({ ...moment(null), stunts: [blown] });
		const card = planMoment(null, false);
		expect(stuntsOf(strip.drawn).at(-1)).toEqual([
			'stunt',
			blown,
			(card && !card.grow ? card.show : 0) / 1000,
		]);
		// Without the strip, the card alone.
		host.skipMoment();
		host.showStrip(null);
		const before = stuntsOf(strip.drawn).length;
		void context.strip.moment({ ...moment(null), stunts: [blown] });
		expect(stuntsOf(strip.drawn)).toHaveLength(before);
	});

	it('lets the moment’s stunts finish after it, by the phase’s end, and ends them as the phase moves on', async () => {
		const { host, clock, stay, strip, context } = await atTheTable();
		const launched = { stunt: 'launched', ids: ['ana'], to: 'fountain' } as const;
		void context.strip.moment({ ...moment(NOW + 12_000), stunts: [launched] });
		expect(stuntsOf(strip.drawn)).toHaveLength(1);
		// Over in its time: its launch runs back on, by the phase's end.
		let spent = 0;
		while (host.moment.state !== null && spent < 10_000) {
			clock.advance(100);
			spent += 100;
		}
		await settled();
		expect(stuntsOf(strip.drawn)).toHaveLength(1);
		// Back at its table doesn't end it either.
		host.back('games');
		expect(stuntsOf(strip.drawn)).toHaveLength(1);
		// The next phase does, as the room has them.
		stay.in(roomWith({ step: 4 }));
		await settled();
		expect(stuntsOf(strip.drawn).at(-1)).toEqual(['stuntEnded', 'launched']);
	});

	it('grows the strip over the game, moving in on whom it’s about, and ends before the phase that follows', async () => {
		const { host, clock, strip, ask } = await atTheTable();
		const deadline = NOW + 6_000;
		const out = ask(deadline);
		expect(host.moment.state).toEqual({
			grow: true,
			title: 'Ana was the impostor!',
			detail: 'The impostor was caught!',
		});
		expect(closeUps(strip.drawn)).toEqual([['closeUp', 'ana']]);
		// Its time runs on the server's clock: by the time the strip has shrunk back, the phase is
		// still on, by a margin.
		let spent = 0;
		while (host.moment.state !== null && spent < 10_000) {
			clock.advance(100);
			spent += 100;
		}
		await settled();
		expect(out.back).toBe(true);
		expect(closeUps(strip.drawn)).toEqual([
			['closeUp', 'ana'],
			['closeUp', null],
		]);
		expect(NOW + spent + MOVE_MS).toBeLessThan(deadline);
	});

	it('plays shorter as less of the phase is left, then as a card, then not at all', async () => {
		const { host, clock, strip, ask } = await atTheTable();
		ask(NOW + 2_500);
		expect(host.moment.state).toMatchObject({ grow: false });
		expect(closeUps(strip.drawn)).toEqual([]);
		clock.advance(2_000);
		expect(host.moment.state).toBeNull();
		const out = ask(NOW + 1_000);
		await settled();
		expect(host.moment.state).toBeNull();
		expect(out.back).toBe(true);
	});

	it('shows a card, and grows nothing, with less motion or without the strip', async () => {
		const { host, strip, ask, setReducedMotion } = await atTheTable();
		setReducedMotion(true);
		ask(null);
		expect(host.moment.state).toMatchObject({ grow: false });
		expect(closeUps(strip.drawn)).toEqual([]);
		setReducedMotion(false);
		host.showStrip(null);
		ask(null);
		expect(host.moment.state).toMatchObject({ grow: false });
		expect(closeUps(strip.drawn)).toEqual([]);
	});

	it('ends as the phase moves on, and goes on as the room opens again on the same phase', async () => {
		const { host, stay, strip, ask } = await atTheTable();
		const out = ask(null);
		stay.reconnecting(roomWith());
		stay.in(roomWith());
		await settled();
		expect(host.moment.state).not.toBeNull();
		expect(out.back).toBe(false);
		stay.in(roomWith({ step: 4 }));
		await settled();
		expect(host.moment.state).toBeNull();
		expect(out.back).toBe(true);
		expect(closeUps(strip.drawn).at(-1)).toEqual(['closeUp', null]);
	});

	it('skips at once on Back at its table, before the game’s own layers, and on a tap, A or Enter', async () => {
		const { host, context, ask } = await atTheTable();
		const onBack = vi.fn();
		context.claimBack(onBack);
		const first = ask(null);
		// Not from another table.
		expect(host.back(ELSEWHERE)).toBe(false);
		expect(host.moment.state).not.toBeNull();
		expect(host.back('games')).toBe(true);
		await settled();
		expect(host.moment.state).toBeNull();
		expect(first.back).toBe(true);
		expect(onBack).not.toHaveBeenCalled();
		const second = ask(null);
		expect(host.skipMoment()).toBe(true);
		await settled();
		expect(second.back).toBe(true);
		expect(host.skipMoment()).toBe(false);
		// With none playing, Back goes to the game's layer again.
		expect(host.back('games')).toBe(true);
		expect(onBack).toHaveBeenCalledTimes(1);
	});

	it('plays nothing while the player looks elsewhere, and ends as they look away', async () => {
		const { host, ask } = await atTheTable();
		const playing = ask(null);
		host.showGame(false);
		await settled();
		expect(host.moment.state).toBeNull();
		expect(playing.back).toBe(true);
		const away = ask(null);
		await settled();
		expect(host.moment.state).toBeNull();
		expect(away.back).toBe(true);
	});

	it('ends grown as the strip goes, a card going on, and ends as the game does', async () => {
		const { host, stay, strip, context, ask } = await atTheTable();
		ask(null);
		host.showStrip(null);
		expect(host.moment.state).toBeNull();
		expect(closeUps(strip.drawn)).toEqual([
			['closeUp', 'ana'],
			['closeUp', null],
		]);
		ask(null);
		expect(host.moment.state).toMatchObject({ grow: false });
		host.showStrip({ fromLeft: [1, 0, 2], cues: strip.drawer });
		expect(host.moment.state).toMatchObject({ grow: false });
		expect(closeUps(strip.drawn)).toHaveLength(2);
		stay.in(roomWith({ game: null }));
		expect(host.moment.state).toBeNull();
		void context.strip.moment(moment(null));
		expect(host.moment.state).toBeNull();
	});
});

describe('createGameHost: the game’s start and its memory', () => {
	it('tells a game the room started while the player was in it, as its news comes after its view', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith({ game: null }));
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		expect(context.room.state.started).toBe(false);
		stay.hear(GAME_STARTED);
		expect(context.room.state.started).toBe(true);
		stay.in(roomWith({ step: 4 }));
		expect(context.room.state.started).toBe(true);
	});

	it('tells it from the first snapshot when the news came before its view', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith({ game: null }));
		stay.hear(GAME_STARTED);
		stay.in(roomWith());
		await loaded();
		expect(mountedOf({ game }).context.room.state.started).toBe(true);
	});

	it('never tells a game that ran as the player came in, nor after a fresh welcome', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith({ game: null }));
		stay.hear(GAME_STARTED);
		const room = roomWith();
		stay.hear({
			t: 'welcome',
			you: room.you,
			seq: room.seq,
			serverTime: 1_234,
			view: room.view,
			private: room.private,
			online: room.online,
		});
		stay.in(roomWith());
		await loaded();
		expect(mountedOf({ game }).context.room.state.started).toBe(false);
	});

	it('gives the game what it keeps on the device, under its own name', async () => {
		const { game, enter, loaded, kept } = setUp();
		enter().in(roomWith());
		await loaded();
		const { memory } = mountedOf({ game }).context;
		memory.set('tip.vote', 'seen');
		expect(kept.get('game.impostor.tip.vote')).toBe('seen');
		expect(memory.get('tip.vote')).toBe('seen');
	});

	it('gives it what game-kit’s pieces keep on the device, under game-kit’s name', async () => {
		const { game, enter, loaded, kept } = setUp();
		enter().in(roomWith());
		await loaded();
		const { kitMemory: memory } = mountedOf({ game }).context;
		memory?.set('secretCard.spot', '0,0');
		expect(kept.get('kit.secretCard.spot')).toBe('0,0');
		expect(memory?.get('secretCard.spot')).toBe('0,0');
	});

	it('offers the game sharing its result, naming the game, and takes none once it ended', async () => {
		const { game, enter, loaded, shared } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { share } = mountedOf({ game }).context;
		const result = {
			podium: [{ id: 'ana', name: 'ANA', avatar: null, points: '5 points', place: 1 }],
		};
		share?.(result);
		expect(shared).toEqual([{ game: 'impostor', result }]);
		stay.in(roomWith({ game: null }));
		share?.(result);
		expect(shared).toHaveLength(1);
	});

	it('offers the game playing it again from its podium, on the step the player pressed it on', async () => {
		const { game, enter, loaded } = setUp();
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { again } = mountedOf({ game }).context;
		stay.in(roomWith({ game: { ...IMPOSTOR, phase: GAME_OVER_PHASE }, step: 6 }));
		await expect(again?.()).resolves.toMatchObject({ ok: true });
		expect(stay.acted).toEqual([[playAgain(), { atStep: 6 }]]);
	});

	it('offers the game the app’s family card, for its podium to draw', async () => {
		const { game, enter, loaded, family } = setUp();
		enter().in(roomWith());
		await loaded();
		expect(mountedOf({ game }).context.family).toBe(family);
	});

	it('offers playing again neither in the night’s final, whose end opens the awards, nor in a game the room starts on its own', async () => {
		const final = setUp();
		final.enter().in(roomWith({ session: { played: 5, since: null, awardsFrom: 5, final: true } }));
		await final.loaded();
		expect(mountedOf(final).context.again).toBeUndefined();
		const opened = setUp(({ module }) => ({
			impostor: {
				name: NAME,
				card: fakeCard(),
				load: () => Promise.resolve(module),
				available: true,
				opens: { action: openAwards, waitsForNight: true },
			},
		}));
		opened.enter().in(roomWith());
		await settled();
		expect(mountedOf(opened).context.again).toBeUndefined();
	});

	it('tells the game the player’s streamer mode, as it’s on and at once as they switch it', async () => {
		const { game, enter, loaded, streamerMode } = setUp();
		streamerMode.set(true);
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		expect(context.room.state.streamerMode).toBe(true);
		const seen: (boolean | undefined)[] = [];
		context.room.subscribe((room) => seen.push(room.streamerMode));
		streamerMode.set(false);
		expect(context.room.state).toMatchObject({ phase: 'role_reveal', streamerMode: false });
		stay.in(roomWith({ step: 4 }));
		expect(context.room.state.streamerMode).toBeUndefined();
		streamerMode.set(true);
		stay.in(roomWith({ step: 5 }));
		expect(seen).toEqual([true, false, undefined, true, true]);
		expect(game.mounts).toHaveLength(1);
	});

	it('tells the game the mode only where the player keeps its secrets in the card, at once as they switch it', async () => {
		const { game, enter, loaded, streamerMode, secretGames } = setUp();
		streamerMode.set(true);
		secretGames.set('impostor', false);
		const stay = enter();
		stay.in(roomWith());
		await loaded();
		const { context } = mountedOf({ game });
		expect(context.room.state.streamerMode).toBeUndefined();
		const seen: (boolean | undefined)[] = [];
		context.room.subscribe((room) => seen.push(room.streamerMode));
		secretGames.set('rate', false);
		secretGames.set('impostor', true);
		expect(context.room.state).toMatchObject({ phase: 'role_reveal', streamerMode: true });
		stay.in(roomWith({ step: 4 }));
		secretGames.set('impostor', false);
		expect(context.room.state.streamerMode).toBe(false);
		stay.in(roomWith({ step: 5 }));
		streamerMode.set(false);
		secretGames.set('impostor', true);
		expect(seen).toEqual([undefined, true, true, false, undefined]);
		expect(game.mounts).toHaveLength(1);
	});
});

/** A match of rounds of other games, as the room runs it. */
const SHUFFLE: GameState = { id: 'shuffle', phase: 'spin', deadline: 90_000, view: { stage: 1 } };

/**
 * The tiny game that plays rounds of the others the host is tested with, which only records what
 * it's given, for the test to play its rounds: never in the build. It lets none of them go itself.
 */
function fakeMatch() {
	const mounts: { readonly target: FakeElement; readonly context: RoundsContext }[] = [];
	let unmounted = 0;
	const module: RoundsModule = {
		id: 'shuffle',
		texts: {
			en: { round: 'Round {n}' },
			es: { round: '[es] Round {n}' },
			pt: { round: '[pt] Round {n}' },
		},
		mountLobby: () => ({ unmount() {} }),
		mount(target, context) {
			mounts.push({ target: target as unknown as FakeElement, context });
			return {
				unmount() {
					unmounted += 1;
					return Promise.resolve();
				},
			};
		},
	};
	return { module, mounts, unmounted: () => unmounted };
}

/**
 * A match running at the table, from a fake registry: the game that plays rounds of the others, and
 * two games it plays rounds of, each with its own texts.
 */
async function aMatch({ audience }: Pick<RoomOptions, 'audience'> = {}) {
	const match = fakeMatch();
	const quiz = fakeGame('quiz', 'Quiz says hello');
	const rate = fakeGame('rate', 'Rate says hello');
	const listing = { card: fakeCard(), available: true };
	const set = setUp(() => ({
		shuffle: {
			...listing,
			name: NAME,
			playsRounds: true,
			load: () => Promise.resolve(match.module),
		},
		quiz: { ...listing, name: NAME, load: () => Promise.resolve(quiz.module) },
		rate: { ...listing, name: NAME, load: () => Promise.resolve(rate.module) },
	}));
	const stay = set.enter();
	stay.in(roomWith({ game: SHUFFLE, ...(audience ? { audience } : {}) }));
	await settled();
	const mounted = match.mounts.at(-1);
	if (!mounted) throw new Error('No match mounted');
	const { context } = mounted;
	/** Plays a round of `id` in a place of its own, from the match's room, as the match does. */
	const play = async (id: string) => {
		const place = fakeStage();
		const room = createStore<GameSnapshot>({
			...context.room.state,
			phase: 'answer',
			asRound: true,
			started: false,
		});
		const round = context.rounds.play(id, asElement(place), room);
		await settled();
		return { place, room, round };
	};
	return { ...set, stay, match, quiz, rate, context, play };
}

/** The round's game the host mounted last, which the test expects there. */
function roundOf(game: ReturnType<typeof fakeGame>) {
	const mounted = game.mounts.at(-1);
	if (!mounted) throw new Error('No round mounted');
	return mounted;
}

describe('createGameHost: rounds of other games', () => {
	it('gives the way to play a round only to the game marked as playing rounds of the others', async () => {
		const { context, quiz, stay } = await aMatch();
		expect(context.rounds).toBeDefined();
		expect(context.games.name('quiz')).toBe('A game');
		// The room's game on its own, the round's game played as one, never gets it.
		stay.in(roomWith({ game: { ...IMPOSTOR, id: 'quiz' } }));
		await settled();
		expect('rounds' in roundOf(quiz).context).toBe(false);
	});

	it('offers the match sharing its result, and a round never', async () => {
		const { context, quiz, play, shared } = await aMatch();
		const result = { podium: [] };
		context.share?.(result);
		expect(shared).toEqual([{ game: 'shuffle', result }]);
		await play('quiz');
		expect('share' in roundOf(quiz).context).toBe(false);
	});

	it('offers the match the family card, and a round never', async () => {
		const { context, quiz, play, family } = await aMatch();
		expect(context.family).toBe(family);
		await play('quiz');
		expect('family' in roundOf(quiz).context).toBe(false);
	});

	it('plays a round for someone in the audience with the audience’s room the match hands in, and sends their moves', async () => {
		const { host, context, quiz, stay, play } = await aMatch({ audience: true });
		expect(context.room.state).toMatchObject({ you: AUDIENCE_SEAT, inAudience: true });
		host.showStrip({ fromLeft: [1, 0, 2], cues: fakeDrawer().drawer });
		const { room } = await play('quiz');
		const given = roundOf(quiz).context;
		expect(given.room.state).toBe(room.state);
		expect(given.room.state).toMatchObject({
			you: AUDIENCE_SEAT,
			inAudience: true,
			crowd: { count: 0, top: [], last: null },
			asRound: true,
		});
		expect(given.strip.state).toEqual({ shown: false, atTable: [] });
		const answer: Action<'stale'> = { type: 'game.answer', payload: { index: 2 }, errors: [] };
		await given.act(answer, { atStep: 3 });
		expect(stay.acted).toEqual([[answer, { atStep: 3 }]]);
	});

	it('plays a round in the match’s place, with its own texts and memory, the room the match hands in, and the room’s actions and strip', async () => {
		const { host, context, quiz, rate, stay, kept, play, setLocale } = await aMatch();
		host.showStrip({ fromLeft: [1, 0, 2], cues: fakeDrawer().drawer });
		const { place, room, round } = await play('quiz');
		const given = roundOf(quiz);
		expect(place.children).toEqual([given.target]);
		expect(given.context.room.state).toBe(room.state);
		expect(given.context.strip.state).toEqual(context.strip.state);
		expect(given.context.games?.name('rate')).toBe('A game');
		expect(given.context.t('greeting', { name: 'Ana' })).toBe('Quiz says hello, Ana');
		expect(context.t('round', { n: 2 })).toBe('Round 2');
		given.context.memory.set('tip', 'seen');
		context.memory.set('tip', 'kept');
		expect(kept.get('game.quiz.tip')).toBe('seen');
		expect(kept.get('game.shuffle.tip')).toBe('kept');
		const action: Action<'stale'> = { type: 'game.answer', payload: { index: 2 }, errors: [] };
		await given.context.act(action, { atStep: 3 });
		expect(stay.acted).toEqual([[action, { atStep: 3 }]]);
		void round.unmount();
		// The next round, of another game, has its own.
		await play('rate');
		const next = roundOf(rate);
		setLocale('es');
		expect(next.context.t('greeting', { name: 'Ana' })).toBe('[es] Rate says hello, Ana');
		next.context.memory.set('tip', 'seen');
		expect(kept.get('game.rate.tip')).toBe('seen');
	});

	it('keeps the match in streamer mode, and a round only where the player keeps its game’s secrets in the card', async () => {
		const { context, quiz, play, streamerMode, secretGames } = await aMatch();
		streamerMode.set(true);
		secretGames.set('rate', false);
		expect(context.room.state.streamerMode).toBe(true);
		await play('quiz');
		const round = roundOf(quiz).context.room;
		expect(round.state.streamerMode).toBe(true);
		secretGames.set('quiz', false);
		expect(round.state).toMatchObject({ phase: 'answer', streamerMode: false });
		expect(context.room.state.streamerMode).toBe(true);
		secretGames.set('quiz', true);
		expect(round.state.streamerMode).toBe(true);
	});

	it('gives a round the same memory of game-kit’s pieces as the match', async () => {
		const { context, quiz, kept, play } = await aMatch();
		await play('quiz');
		context.kitMemory?.set('secretCard.spot', '0.1,0.9');
		expect(roundOf(quiz).context.kitMemory?.get('secretCard.spot')).toBe('0.1,0.9');
		roundOf(quiz).context.kitMemory?.set('secretCard.spot', '0.9,0.1');
		expect(kept.get('kit.secretCard.spot')).toBe('0.9,0.1');
		expect(context.kitMemory?.get('secretCard.spot')).toBe('0.9,0.1');
	});

	it('gives Back to a round’s layers before the match’s, tells the match while they cover it, and lets them go with the round', async () => {
		const { host, context, quiz, play } = await aMatch();
		const covered: boolean[] = [];
		context.rounds.covered.subscribe((now) => covered.push(now));
		const matchBack = vi.fn();
		context.claimBack(matchBack);
		const { round } = await play('quiz');
		const roundBack = vi.fn();
		const release = roundOf(quiz).context.claimBack(roundBack);
		expect(context.rounds.covered.state).toBe(true);
		expect(host.back('games')).toBe(true);
		expect(roundBack).toHaveBeenCalledTimes(1);
		expect(matchBack).not.toHaveBeenCalled();
		release();
		expect(context.rounds.covered.state).toBe(false);
		expect(host.back('games')).toBe(true);
		expect(matchBack).toHaveBeenCalledTimes(1);
		// A layer still open as the round goes takes Back no more.
		roundOf(quiz).context.claimBack(roundBack);
		void round.unmount();
		expect(context.rounds.covered.state).toBe(false);
		host.back('games');
		expect(roundBack).toHaveBeenCalledTimes(1);
		expect(matchBack).toHaveBeenCalledTimes(2);
		expect(covered).toEqual([false, true, false, true, false]);
	});

	it('never tells the match a round’s field covers it, though the field takes Back first, and still tells it of a layer over the field', async () => {
		const { host, context, quiz, play } = await aMatch();
		const covered: boolean[] = [];
		context.rounds.covered.subscribe((now) => covered.push(now));
		const matchBack = vi.fn();
		context.claimBack(matchBack);
		await play('quiz');
		const round = roundOf(quiz).context;
		const leaveField = vi.fn();
		const freeField = round.claimBack(leaveField, 'field');
		expect(context.rounds.covered.state).toBe(false);
		expect(host.back('games')).toBe(true);
		expect(leaveField).toHaveBeenCalledTimes(1);
		expect(matchBack).not.toHaveBeenCalled();
		// A layer over the field covers it, said as one or not, and takes Back before it.
		const closeRules = vi.fn();
		for (const claim of [undefined, 'layer'] as const) {
			const freeRules = round.claimBack(closeRules, claim);
			expect(context.rounds.covered.state).toBe(true);
			host.back('games');
			freeRules();
			expect(context.rounds.covered.state).toBe(false);
		}
		expect(closeRules).toHaveBeenCalledTimes(2);
		expect(leaveField).toHaveBeenCalledTimes(1);
		freeField();
		expect(host.back('games')).toBe(true);
		expect(matchBack).toHaveBeenCalledTimes(1);
		expect(covered).toEqual([false, true, false, true, false]);
	});

	it('needs the height while the match’s or a round’s asks hold, and lets the round’s go with it', async () => {
		const { host, context, quiz, play } = await aMatch();
		const { round } = await play('quiz');
		roundOf(quiz).context.claimHeight();
		expect(host.height.state).toBe(true);
		const letGo = context.claimHeight();
		void round.unmount();
		expect(host.height.state).toBe(true);
		letGo();
		expect(host.height.state).toBe(false);
		const next = await play('quiz');
		roundOf(quiz).context.claimHeight();
		expect(host.height.state).toBe(true);
		void next.round.unmount();
		expect(host.height.state).toBe(false);
	});

	it('lays a round’s cues over the match’s on the strip, and clears them and its reactions as it goes', async () => {
		const { host, context, quiz, rate, play } = await aMatch();
		const strip = fakeDrawer();
		context.strip.point({ ana: 'beto' });
		host.showStrip({ fromLeft: [1, 0, 2], cues: strip.drawer });
		expect(strip.drawn).toEqual([['cues', { pointing: { ana: 'beto' }, turn: null }]]);
		const { round } = await play('quiz');
		const { strip: cues } = roundOf(quiz).context;
		cues.point({ beto: 'cata' });
		cues.turn('cata');
		cues.react(['cata'], 'joy');
		expect(strip.drawn.slice(1)).toEqual([
			['cues', { pointing: { ana: 'beto', beto: 'cata' }, turn: null }],
			['cues', { pointing: { ana: 'beto', beto: 'cata' }, turn: 'cata' }],
			['react', ['cata'], 'joy'],
		]);
		void round.unmount();
		expect(strip.drawn.slice(4)).toEqual([
			['cues', { pointing: { ana: 'beto' }, turn: null }],
			['endReactions'],
		]);
		// Gone, it asks for nothing more; a round that didn't react ends none of the match's.
		cues.point({ ana: 'cata' });
		cues.react(['ana'], 'surprise');
		const next = await play('rate');
		roundOf(rate).context.strip.turn('ana');
		void next.round.unmount();
		expect(strip.drawn.slice(6)).toEqual([
			['cues', { pointing: { ana: 'beto' }, turn: 'ana' }],
			['cues', { pointing: { ana: 'beto' }, turn: null }],
		]);
	});

	it('lets nothing of a round outlive it, and keeps the match’s reactions that come after it', async () => {
		const { host, context, quiz, rate, play } = await aMatch();
		const strip = fakeDrawer();
		host.showStrip({ fromLeft: [1, 0, 2], cues: strip.drawer });
		// A round whose game points, stands one out and reacts, as the Impostor's vote does.
		const first = await play('quiz');
		const { strip: cues } = roundOf(quiz).context;
		cues.point({ ana: 'beto' });
		cues.turn('cata');
		cues.react(['ana'], 'surprise');
		// The room leaves the round for the standings: the round goes, then the match is glad for its
		// first.
		void first.round.unmount();
		context.strip.react(['beto'], 'joy');
		expect(strip.drawn.slice(4)).toEqual([
			['cues', { pointing: {}, turn: null }],
			['endReactions'],
			['react', ['beto'], 'joy'],
		]);
		// Gone, it asks for nothing more, and the next round, which doesn't react, ends none of the
		// match's as it goes.
		cues.react(['ana'], 'surprise');
		cues.turn('ana');
		const next = await play('rate');
		roundOf(rate).context.strip.turn('ana');
		void next.round.unmount();
		expect(strip.drawn.slice(7)).toEqual([
			['cues', { pointing: {}, turn: 'ana' }],
			['cues', { pointing: {}, turn: null }],
		]);
	});

	it('ends a round’s end-of-round moment as the round goes, and the match’s plays on', async () => {
		const { host, context, quiz, play } = await aMatch();
		host.showGame(true);
		host.showStrip({ fromLeft: [1, 0, 2], cues: fakeDrawer().drawer });
		const moment: StripMoment = {
			focus: 'ana',
			title: 'Right!',
			detail: 'Ana got it',
			until: null,
		};
		const first = await play('quiz');
		void roundOf(quiz).context.strip.moment(moment);
		expect(host.moment.state).toMatchObject({ title: 'Right!' });
		void first.round.unmount();
		expect(host.moment.state).toBeNull();
		const second = await play('quiz');
		void context.strip.moment({ ...moment, title: 'Round won' });
		void second.round.unmount();
		expect(host.moment.state).toMatchObject({ title: 'Round won' });
	});

	it('plays a round’s sounds only while it’s mounted', async () => {
		const { context, quiz, sounds, play } = await aMatch();
		const { round } = await play('quiz');
		const { sound } = roundOf(quiz).context;
		sound.play('flip.mp3');
		void round.unmount();
		sound.play('tick.mp3');
		context.sound.play('pop.mp3');
		expect(sounds.played).toEqual(['flip.mp3', 'pop.mp3']);
	});

	it('takes a round away once its exit has played', async () => {
		const { quiz, play } = await aMatch();
		const { place, round } = await play('quiz');
		const gone = { done: false };
		void round.unmount().then(() => (gone.done = true));
		expect(quiz.unmounted()).toBe(1);
		await settled();
		expect(place.children).toHaveLength(1);
		quiz.exit();
		await settled();
		expect(place.children).toEqual([]);
		expect(gone.done).toBe(true);
	});

	it('lets every round of a match that ends go, whatever the match does', async () => {
		const { host, match, quiz, stay, play } = await aMatch();
		await play('quiz');
		const { context } = roundOf(quiz);
		const onBack = vi.fn();
		context.claimBack(onBack);
		context.claimHeight();
		stay.in(roomWith({ game: null }));
		expect(match.unmounted()).toBe(1);
		expect(quiz.unmounted()).toBe(1);
		expect(host.back('games')).toBe(false);
		expect(host.height.state).toBe(false);
		expect(onBack).not.toHaveBeenCalled();
	});

	it('lets a round go that a match played as it failed to mount', async () => {
		const quiz = fakeGame('quiz');
		const broken: RoundsModule = {
			...fakeMatch().module,
			mount(target, { rounds, room }) {
				rounds.play('quiz', target, room);
				throw new Error('broken');
			},
		};
		const listing = { name: NAME, card: fakeCard(), available: true };
		const { host, notes, reported, enter } = setUp(() => ({
			shuffle: { ...listing, playsRounds: true, load: () => Promise.resolve(broken) },
			quiz: { ...listing, load: () => Promise.resolve(quiz.module) },
		}));
		enter().in(roomWith({ game: SHUFFLE }));
		await settled();
		expect(host.state).toEqual({ kind: 'failed', table: 'games' });
		expect(reported).toEqual([new Error('broken')]);
		expect(notes.map(({ drawn }) => drawn)).toEqual([false]);
		expect(quiz.mounts).toHaveLength(0);
	});

	it('shows the card for a round of a game this app doesn’t have, asks for a version check, and the room goes on', async () => {
		const { host, notes, missingRounds, play } = await aMatch();
		await play('a_newer_game');
		expect(notes.map(({ said }) => said)).toEqual([['missing']]);
		expect(missingRounds()).toBe(1);
		expect(host.state).toEqual({ kind: 'playing', table: 'games' });
	});
});
