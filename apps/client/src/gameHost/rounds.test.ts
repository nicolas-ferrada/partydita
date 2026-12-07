import { UNAVAILABLE, type Timers } from '@partydita/core';
import type { GameContext, GameSnapshot, Readable, RoundsModule } from '@partydita/game-kit';
import { MOTION } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import { createSecretGames } from '../secretGames';
import { NO_CUES } from './cues';
import { EXIT_LIMIT_MS } from './exit';
import { fakeCard } from './fakeCard';
import type { GameRegistry, PlainModule } from './registry';
import { createRounds, type RoundNote } from './rounds';
import type { Scope } from './scope';
import { createStore } from './store';

/**
 * An element as the round player uses one: made by the place's document, put in it and taken out,
 * hidden and shown, and faded in, on a page whose player asks for less motion or not.
 */
interface FakeElement {
	className: string;
	hidden: boolean;
	removed: boolean;
	parent?: FakePlace;
	/** The animations played on it, as what they were played with. */
	readonly played: unknown[][];
	readonly ownerDocument: {
		readonly defaultView: { matchMedia(query: string): { matches: boolean } };
	};
	animate(...args: unknown[]): object;
	remove(): void;
}

interface FakePlace {
	readonly children: FakeElement[];
	readonly ownerDocument: { createElement(tag: string): FakeElement };
	append(element: FakeElement): void;
}

function fakePlace(lessMotion = false): FakePlace {
	const defaultView = {
		matchMedia: (query: string) => ({
			matches: lessMotion && query === '(prefers-reduced-motion: reduce)',
		}),
	};
	const place: FakePlace = {
		children: [],
		ownerDocument: {
			createElement: () => ({
				className: '',
				hidden: false,
				removed: false,
				played: [],
				ownerDocument: { defaultView },
				animate(...args) {
					this.played.push(args);
					return {};
				},
				remove() {
					this.removed = true;
					if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
				},
			}),
		},
		append(element) {
			element.parent = place;
			place.children.push(element);
		},
	};
	return place;
}

const asElement = (place: FakePlace): HTMLElement => place as unknown as HTMLElement;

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

/** The round as the match hands it in. */
const ROOM: Readable<GameSnapshot> = createStore<GameSnapshot>({
	phase: 'answer',
	deadline: 60_000,
	step: 3,
	view: { question: 1 },
	private: null,
	seats: [],
	you: 'beto',
	host: 'ana',
	watching: false,
	started: false,
	asRound: true,
	live: true,
});

/** A round's game, which records where it's mounted and with what: never in the build. */
function fakeGame(id: 'quiz' | 'rate') {
	// Where each mount was, with what, and whether its element showed as it was mounted.
	const mounts: {
		readonly target: FakeElement;
		readonly context: GameContext;
		readonly shown: boolean;
	}[] = [];
	const exits: (() => void)[] = [];
	let unmounted = 0;
	let failing = false;
	const module: PlainModule = {
		id,
		texts: { en: {}, es: {}, pt: {} },
		mountLobby: () => ({ unmount() {} }),
		mount(target, context) {
			if (failing) throw new Error('broken');
			const element = target as unknown as FakeElement;
			mounts.push({ target: element, context, shown: !element.hidden });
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
		exit: () => exits.splice(0).forEach((done) => done()),
		unmounted: () => unmounted,
		fail: (on: boolean) => void (failing = on),
	};
}

/**
 * The rounds, with fake games, and what their places say. Its shape held (`held`), a place's wait
 * is over only once the test says; otherwise as soon as its game came, as with nothing drawn there.
 * The version watch finds a newer build out where `newer` says so.
 */
function setUp({
	held = false,
	newer = false,
}: { readonly held?: boolean; readonly newer?: boolean } = {}) {
	const quiz = fakeGame('quiz');
	const rate = fakeGame('rate');
	// Each fetch of a game's module, which the test settles.
	const loads: {
		readonly id: string;
		resolve(module: PlainModule): void;
		reject(error: unknown): void;
	}[] = [];
	const loader = (id: string) => () =>
		new Promise<PlainModule>((resolve, reject) => loads.push({ id, resolve, reject }));
	const entry = {
		name: { en: 'A game', es: '[es] A game', pt: '[pt] A game' },
		card: fakeCard(),
		available: true,
	};
	const match: RoundsModule = { ...quiz.module, id: 'shuffle' };
	const registry: GameRegistry = {
		quiz: { ...entry, load: loader('quiz') },
		rate: { ...entry, load: loader('rate') },
		shuffle: { ...entry, playsRounds: true, load: () => Promise.resolve(match) },
	};
	const clock = fakeTimers();
	// What each round's place says, by the place, as it changes, and whether it's still drawn; and
	// what it calls as the wait it shows is over, once its game came.
	const notes = new Map<
		FakePlace,
		{
			readonly said: RoundNote[];
			readonly retry: () => void;
			readonly show: () => void;
			drawn: boolean;
		}
	>();
	// Each scope made for a round, with what it was made from.
	const scopes: {
		readonly id: string;
		readonly module: PlainModule;
		readonly room: Readable<GameSnapshot>;
		readonly scope: Scope;
	}[] = [];
	let missing = 0;
	const reported: unknown[] = [];
	// The games whose secrets the player keeps in the secret card, every one's until the test says.
	const choice = createSecretGames(UNAVAILABLE);
	const rounds = createRounds({
		registry,
		timers: clock.timers,
		scope(id, module, room) {
			let live = true;
			const scope: Scope = {
				context: { memory: { id } } as unknown as GameContext,
				get live() {
					return live;
				},
				back: undefined,
				covers: false,
				height: false,
				cues: NO_CUES,
				reacted: false,
				letGo: () => void (live = false),
			};
			scopes.push({ id, module, room, scope });
			return scope;
		},
		notes(place, note, retry, show) {
			const shown = { said: [] as RoundNote[], retry, show, drawn: true };
			notes.set(place as unknown as FakePlace, shown);
			const stop = note.subscribe((now) => {
				shown.said.push(now);
				if (now === 'came' && !held) show();
			});
			return () => {
				stop();
				shown.drawn = false;
			};
		},
		missing: () => void (missing += 1),
		version: { checkNow: () => Promise.resolve(newer) },
		report: (error) => void reported.push(error),
		covered: createStore(false),
		secretGames: choice,
	});
	/** Settles the first fetch of `id`'s module that's on its way, with its module or a failure. */
	const load = async (id: 'quiz' | 'rate', ok = true) => {
		const index = loads.findIndex((each) => each.id === id);
		const [found] = loads.splice(index, 1);
		if (ok) found?.resolve(id === 'quiz' ? quiz.module : rate.module);
		else found?.reject(new Error('offline'));
		await settled();
	};
	const noteOf = (place: FakePlace) => {
		const shown = notes.get(place);
		if (!shown) throw new Error('No note drawn there');
		return shown;
	};
	return {
		rounds,
		quiz,
		rate,
		loads,
		load,
		clock,
		scopes,
		noteOf,
		reported,
		choice,
		missing: () => missing,
	};
}

describe('createRounds: playing a round', () => {
	it('says the round’s game is loading in its place, and mounts it there once it’s in, with a scope of its own', async () => {
		const { rounds, quiz, loads, load, scopes, noteOf } = setUp();
		const place = fakePlace();
		rounds.player.play('quiz', asElement(place), ROOM);
		expect(noteOf(place).said).toEqual(['loading']);
		expect(loads.map(({ id }) => id)).toEqual(['quiz']);
		expect(quiz.mounts).toHaveLength(0);
		await load('quiz');
		const [mounted] = quiz.mounts;
		expect(mounted?.target.className).toBe('game');
		expect(place.children).toEqual([mounted?.target]);
		// Made for the round's game, from the room the match handed in.
		expect(scopes).toMatchObject([{ id: 'quiz', module: quiz.module }]);
		expect(scopes[0]?.room.state).toBe(ROOM.state);
		expect(mounted?.context).toBe(scopes[0]?.scope.context);
		expect(rounds.scopes()).toEqual([scopes[0]?.scope]);
		// The note goes as the game shows.
		expect(noteOf(place).said).toEqual(['loading', 'came']);
		expect(noteOf(place).drawn).toBe(false);
	});

	it('mounts the round’s game only once the wait its place shows is over, where it shows, fading it in where the wait’s shape stood, and takes the note away', async () => {
		const { rounds, quiz, load, noteOf } = setUp({ held: true });
		const place = fakePlace();
		rounds.player.play('quiz', asElement(place), ROOM);
		// Nothing to show before its game came.
		noteOf(place).show();
		expect(noteOf(place).drawn).toBe(true);
		await load('quiz');
		// Its shape stays its least meanwhile, the note in its place, nothing of the game mounted.
		expect(noteOf(place).said).toEqual(['loading', 'came']);
		expect(quiz.mounts).toHaveLength(0);
		expect(place.children).toEqual([]);
		expect(noteOf(place).drawn).toBe(true);
		noteOf(place).show();
		// Mounted where it shows, so that a field it focuses as it mounts takes the focus.
		expect(quiz.mounts.map(({ shown }) => shown)).toEqual([true]);
		const target = quiz.mounts[0]?.target;
		expect(place.children).toEqual([target]);
		expect(target?.played).toEqual([
			[[{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.fade, easing: 'ease-out' }],
		]);
		expect(noteOf(place).drawn).toBe(false);
		// Once is all.
		noteOf(place).show();
		expect(quiz.mounts).toHaveLength(1);
		expect(target?.played).toHaveLength(1);
	});

	it('shows the round’s game at once where the player asks for less motion', async () => {
		const { rounds, quiz, load, noteOf } = setUp({ held: true });
		const place = fakePlace(true);
		rounds.player.play('quiz', asElement(place), ROOM);
		await load('quiz');
		noteOf(place).show();
		expect(quiz.mounts.map(({ shown }) => shown)).toEqual([true]);
		expect(quiz.mounts[0]?.target.played).toEqual([]);
		expect(noteOf(place).drawn).toBe(false);
	});

	it('mounts nothing for a round that went while the wait its place showed stayed', async () => {
		const { rounds, quiz, load, noteOf, scopes } = setUp({ held: true });
		const place = fakePlace();
		const round = rounds.player.play('quiz', asElement(place), ROOM);
		await load('quiz');
		void round.unmount();
		expect(noteOf(place).drawn).toBe(false);
		noteOf(place).show();
		expect(quiz.mounts).toHaveLength(0);
		expect(scopes).toHaveLength(0);
		expect(place.children).toEqual([]);
	});

	it('keeps the round’s secrets in the card only where the player keeps its game’s there, as they switch it', async () => {
		const { rounds, load, scopes, choice } = setUp();
		const match = createStore<GameSnapshot>({ ...ROOM.state, streamerMode: true });
		rounds.player.play('quiz', asElement(fakePlace()), match);
		await load('quiz');
		const room = scopes[0]?.room;
		const told: (boolean | undefined)[] = [];
		room?.subscribe((now) => told.push(now.streamerMode));
		choice.set('rate', false);
		choice.set('quiz', false);
		expect(room?.state).toMatchObject({ phase: 'answer', streamerMode: false });
		match.set({ ...match.state, step: 4 });
		choice.set('quiz', true);
		match.set({ ...match.state, streamerMode: false });
		choice.set('quiz', false);
		expect(told).toEqual([true, false, false, true, false]);
		expect(room?.state).toMatchObject({ step: 4, streamerMode: false });
	});

	it('tells a round that went nothing more of the player’s switches', async () => {
		const { rounds, load, scopes, choice } = setUp();
		const match = createStore<GameSnapshot>({ ...ROOM.state, streamerMode: true });
		const round = rounds.player.play('quiz', asElement(fakePlace()), match);
		await load('quiz');
		const room = scopes[0]?.room;
		const told: (boolean | undefined)[] = [];
		room?.subscribe((now) => told.push(now.streamerMode));
		void round.unmount();
		choice.set('quiz', false);
		expect(told).toEqual([true]);
		expect(room?.state.streamerMode).toBe(true);
	});

	it('fetches a game ahead, once, and plays its round from what it fetched', async () => {
		const { rounds, quiz, loads, load } = setUp();
		rounds.player.preload('quiz');
		rounds.player.preload('quiz');
		expect(loads.map(({ id }) => id)).toEqual(['quiz']);
		await load('quiz');
		rounds.player.play('quiz', asElement(fakePlace()), ROOM);
		await settled();
		expect(loads).toHaveLength(0);
		expect(quiz.mounts).toHaveLength(1);
	});

	it('fetches nothing ahead for a game this app doesn’t have, or the one that plays the rounds', () => {
		const { rounds, loads } = setUp();
		for (const id of ['a_newer_game', 'dilemma', 'shuffle']) rounds.player.preload(id);
		expect(loads).toHaveLength(0);
	});

	it('plays each round anew, in a place and with a scope of its own', async () => {
		const { rounds, quiz, rate, load, scopes } = setUp();
		const first = fakePlace();
		rounds.player.play('quiz', asElement(first), ROOM);
		await load('quiz');
		const second = fakePlace();
		rounds.player.play('rate', asElement(second), ROOM);
		await load('rate');
		const third = fakePlace();
		rounds.player.play('quiz', asElement(third), ROOM);
		await settled();
		expect(quiz.mounts.map(({ target }) => target.parent)).toEqual([first, third]);
		expect(rate.mounts.map(({ target }) => target.parent)).toEqual([second]);
		expect(scopes.map(({ id }) => id)).toEqual(['quiz', 'rate', 'quiz']);
		expect(new Set(scopes.map(({ scope }) => scope)).size).toBe(3);
		expect(rounds.scopes()).toEqual(scopes.map(({ scope }) => scope));
	});
});

describe('createRounds: a round whose game doesn’t come', () => {
	it('says its game failed to load, and loads it again on “Try again”', async () => {
		const { rounds, quiz, loads, load, noteOf } = setUp();
		const place = fakePlace();
		rounds.player.play('quiz', asElement(place), ROOM);
		await load('quiz', false);
		expect(noteOf(place).said).toEqual(['loading', 'failed']);
		expect(place.children).toEqual([]);
		noteOf(place).retry();
		expect(noteOf(place).said).toEqual(['loading', 'failed', 'loading']);
		expect(loads.map(({ id }) => id)).toEqual(['quiz']);
		await load('quiz');
		expect(quiz.mounts).toHaveLength(1);
		expect(noteOf(place).said).toEqual(['loading', 'failed', 'loading', 'came']);
		expect(noteOf(place).drawn).toBe(false);
	});

	it('says a new version is ready where a newer build took its module away, and loads nothing again on “Try again”', async () => {
		const { rounds, quiz, loads, load, noteOf } = setUp({ newer: true });
		const place = fakePlace();
		rounds.player.play('quiz', asElement(place), ROOM);
		await load('quiz', false);
		expect(noteOf(place).said).toEqual(['loading', 'outdated']);
		expect(place.children).toEqual([]);
		noteOf(place).retry();
		expect(noteOf(place).said).toEqual(['loading', 'outdated']);
		expect(loads).toEqual([]);
		expect(quiz.mounts).toHaveLength(0);
	});

	it('fetches again for a round a game whose fetch ahead failed', async () => {
		const { rounds, quiz, loads, load } = setUp();
		rounds.player.preload('quiz');
		await load('quiz', false);
		rounds.player.play('quiz', asElement(fakePlace()), ROOM);
		expect(loads.map(({ id }) => id)).toEqual(['quiz']);
		await load('quiz');
		expect(quiz.mounts).toHaveLength(1);
	});

	it('says a round that failed to mount failed, lets its scope go, reports why, and mounts it on “Try again”', async () => {
		const { rounds, quiz, load, scopes, noteOf, reported } = setUp();
		quiz.fail(true);
		const place = fakePlace();
		rounds.player.play('quiz', asElement(place), ROOM);
		await load('quiz');
		expect(noteOf(place).said).toEqual(['loading', 'came', 'failed']);
		expect(place.children).toEqual([]);
		expect(scopes[0]?.scope.live).toBe(false);
		expect(rounds.scopes()).toEqual([]);
		expect(reported).toEqual([new Error('broken')]);
		quiz.fail(false);
		noteOf(place).retry();
		expect(quiz.mounts).toHaveLength(1);
		expect(rounds.scopes()).toEqual([scopes[1]?.scope]);
		expect(place.children).toEqual([quiz.mounts[0]?.target]);
		expect(noteOf(place).drawn).toBe(false);
	});

	it.each(['a_newer_game', 'dilemma', 'shuffle'])(
		'shows the card for a round of %s, asks for a version check, and loads nothing',
		async (id) => {
			const { rounds, loads, noteOf, missing } = setUp();
			const place = fakePlace();
			const round = rounds.player.play(id, asElement(place), ROOM);
			expect(noteOf(place).said).toEqual(['missing']);
			expect(missing()).toBe(1);
			expect(loads).toHaveLength(0);
			await round.unmount();
			expect(noteOf(place).drawn).toBe(false);
		},
	);
});

describe('createRounds: letting a round go', () => {
	it('lets its scope go as it’s unmounted, and takes it away once its exit has played', async () => {
		const { rounds, quiz, load, scopes } = setUp();
		const place = fakePlace();
		const round = rounds.player.play('quiz', asElement(place), ROOM);
		await load('quiz');
		const gone = { done: false };
		void round.unmount().then(() => (gone.done = true));
		expect(scopes[0]?.scope.live).toBe(false);
		expect(rounds.scopes()).toEqual([]);
		expect(quiz.unmounted()).toBe(1);
		await settled();
		expect(place.children).toHaveLength(1);
		expect(gone.done).toBe(false);
		quiz.exit();
		await settled();
		expect(place.children).toEqual([]);
		expect(gone.done).toBe(true);
		// Once is all: unmounting it again unmounts nothing more.
		await round.unmount();
		expect(quiz.unmounted()).toBe(1);
	});

	it('takes a round away whose exit never settles, once the limit has passed', async () => {
		const { rounds, load, clock } = setUp();
		const place = fakePlace();
		const round = rounds.player.play('quiz', asElement(place), ROOM);
		await load('quiz');
		void round.unmount();
		clock.advance(EXIT_LIMIT_MS - 1);
		expect(place.children).toHaveLength(1);
		clock.advance(1);
		expect(place.children).toEqual([]);
		expect(clock.pending()).toBe(0);
	});

	it('mounts nothing for a round unmounted before its game came in', async () => {
		const { rounds, quiz, load, noteOf } = setUp();
		const place = fakePlace();
		await rounds.player.play('quiz', asElement(place), ROOM).unmount();
		expect(noteOf(place).drawn).toBe(false);
		await load('quiz');
		expect(quiz.mounts).toHaveLength(0);
		expect(place.children).toEqual([]);
	});

	it('lets every round of a match that ends go, and plays none after', async () => {
		const { rounds, quiz, loads, load, scopes, noteOf } = setUp();
		rounds.player.play('quiz', asElement(fakePlace()), ROOM);
		await load('quiz');
		const loading = fakePlace();
		rounds.player.play('rate', asElement(loading), ROOM);
		rounds.end();
		expect(quiz.unmounted()).toBe(1);
		expect(scopes[0]?.scope.live).toBe(false);
		expect(noteOf(loading).drawn).toBe(false);
		expect(rounds.scopes()).toEqual([]);
		const after = fakePlace();
		await rounds.player.play('quiz', asElement(after), ROOM).unmount();
		rounds.player.preload('rate');
		expect(loads.map(({ id }) => id)).toEqual(['rate']);
		expect(after.children).toEqual([]);
		expect(scopes).toHaveLength(1);
	});
});
