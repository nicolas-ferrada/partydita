import {
	translator,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
	type Timers,
} from '@partydita/core';
import type { GameContext, GameModule, GameName, StripMoment } from '@partydita/game-kit';
import type { TableId } from '@partydita/plaza';
import type {
	Action,
	GameState,
	PlayerRole,
	RoomPlayer,
	RoomRef,
	ServerMessage,
} from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import { MOVE_MS } from '../move';
import type { RoomsState } from '../rooms';
import { fakeCard } from './fakeCard';
import { createGameHost, EXIT_LIMIT_MS, type CueDrawer, type HostState } from './host';
import { gameMemories } from './memory';
import type { GameRegistry } from './registry';

const ROOM: RoomRef = { roomId: 'b7'.repeat(32), code: 'KMRT' };

/** A table other than the game's, as an older app's. */
const ELSEWHERE = 'impostor' as TableId;

/** The game's name, which the host doesn't show. */
const NAME: GameName = { en: 'A game', es: '[es] A game' };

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
	readonly audience?: true;
}

/** The room as the connection keeps it: Ana, Beto (the player) and Cata, with `game` running. */
function roomWith({
	game = IMPOSTOR,
	players = [member('ana'), member('beto'), member('cata')],
	private: own = { role: 'civilian' },
	step = 3,
	audience,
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
			session: { played: 0, since: null, awardsFrom: 5 },
			audience: { count: 0 },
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
		checkNow() {},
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
	let state: RoomsState = { kind: 'none' };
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

/** An element as the host uses one: made by the stage's document, put in it and taken out. */
interface FakeElement {
	className: string;
	removed: boolean;
	parent?: FakeStage;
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
 * Its exit plays until the test says it's over.
 */
function fakeGame() {
	const mounts: { readonly target: FakeElement; readonly context: GameContext }[] = [];
	const exits: (() => void)[] = [];
	let unmounted = 0;
	const module: GameModule = {
		id: 'impostor',
		texts: {
			en: { greeting: 'Hello, {name}', points: '{points} points' },
			es: { greeting: '[es] Hello, {name}', points: '[es] {points} points' },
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
	const host = createGameHost({
		rooms,
		registry,
		memory: gameMemories({
			available: true,
			get: (key) => kept.get(key),
			set: (key, value) => Boolean(kept.set(key, value)),
		}),
		locale: () => locale,
		timers: clock.timers,
		onEnd: () => (ends += 1),
		report: (error) => void reported.push(error),
		reducedMotion: () => reduced,
		sound: {
			load: (urls) => void sounds.loaded.push(...urls),
			play: (url, gain) => void sounds.played.push(gain === undefined ? url : `${url} at ${gain}`),
		},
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
		stage,
		enter,
		loaded,
		reported,
		sounds,
		kept,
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

	it('mounts a module that came in before there was a stage, once there is one', async () => {
		const { host, game, enter, loaded } = setUp();
		const stage = fakeStage();
		const release = host.attach(asElement(stage));
		release();
		const later = fakeStage();
		enter().in(roomWith());
		await loaded();
		host.attach(asElement(later));
		expect(game.mounts).toHaveLength(1);
		expect(later.children).toEqual([mountedOf({ game }).target]);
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

	it('mounts nothing for the room’s audience, which isn’t one of its members', async () => {
		const { host, loads, enter } = setUp();
		enter().in(roomWith({ audience: true }));
		expect(loads).toHaveLength(0);
		expect(host.state).toEqual({ kind: 'none' });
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
				name: { en: 'Trivia night', es: '[es] Trivia night' },
				card: fakeCard(),
				wheel: { en: 'Answer fast', es: '[es] Answer fast' },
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
		expect(sounds).toEqual({
			loaded: ['tick.mp3', 'flip.mp3'],
			played: ['flip.mp3', 'pop.mp3 at 0.45'],
		});
		stay.in(roomWith({ game: null }));
		context.sound.play('tick.mp3');
		expect(sounds.played).toEqual(['flip.mp3', 'pop.mp3 at 0.45']);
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
		rooms.set({ kind: 'none' });
		expect(game.unmounted()).toBe(2);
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
		rooms.set({ kind: 'none' });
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
});
