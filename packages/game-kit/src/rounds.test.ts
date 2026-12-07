import { describe, expect, expectTypeOf, it } from 'vitest';
import type {
	GameContext,
	GameSnapshot,
	MountedGame,
	OtherGames,
	Readable,
	RoundPlayer,
	RoundsContext,
	RoundsModule,
} from './index';
import { FORGETFUL } from './memory';

const en = { round: 'Round {n}' } as const satisfies Record<string, string>;

/** A store whose value the test sets. */
function storeOf<Value>(value: Value): Readable<Value> & { set(value: Value): void } {
	const runs = new Set<(value: Value) => void>();
	return {
		subscribe(run) {
			runs.add(run);
			run(value);
			return () => runs.delete(run);
		},
		get state() {
			return value;
		},
		set(next) {
			value = next;
			for (const run of runs) run(value);
		},
	};
}

// A game's room, as the app has always drawn it: it may leave the round flag out.
const room: GameSnapshot = {
	phase: 'spin',
	deadline: 60_000,
	step: 3,
	view: { stage: 2 },
	private: null,
	seats: [],
	you: 'beto',
	host: 'ana',
	watching: false,
	started: true,
	live: true,
};

const games: OtherGames = {
	name: (id) => (id === 'quiz' ? 'Trivia' : null),
	rounds: [],
};

const context: GameContext<typeof en> = {
	room: storeOf(room),
	act: () => new Promise(() => {}),
	clock: { now: () => 0 },
	t: ((key: string) => key) as GameContext<typeof en>['t'],
	kit: ((key: string) => key) as GameContext<typeof en>['kit'],
	strip: {
		...storeOf({ shown: false, atTable: [] }),
		point() {},
		turn() {},
		react() {},
		moment: () => Promise.resolve(),
	},
	claimBack: () => () => {},
	claimHeight: () => () => {},
	sound: { load() {}, play() {} },
	memory: FORGETFUL,
};

/** The way to play a round, which records what the game asks of it. */
function playerOf(asked: string[], covered = storeOf(false)): RoundPlayer {
	return {
		preload: (id) => asked.push(`preload ${id}`),
		play(id, place, round) {
			asked.push(
				`play ${id} in ${place.id}: ${round.state.phase}, a round: ${round.state.asRound}`,
			);
			return {
				unmount() {
					asked.push(`unmount ${id}`);
					return Promise.resolve();
				},
			};
		},
		covered,
	};
}

/**
 * A match of rounds of other games, as a game that plays them draws one: the round's game named,
 * fetched ahead and played in its place, with the match's own controls out of reach while a layer
 * of the round's covers them.
 */
const match: RoundsModule<typeof en> = {
	id: 'shuffle',
	texts: { en, es: { round: '[es] Round {n}' }, pt: { round: '[pt] Round {n}' } },
	mountLobby: () => ({ unmount() {} }),
	mount(target, { room, rounds, games }) {
		rounds.preload('quiz');
		target.title = games.name('quiz') ?? 'a game';
		const round = rounds.play(
			'quiz',
			target,
			storeOf({ ...room.state, phase: 'answer', started: false, asRound: true }),
		);
		const stop = rounds.covered.subscribe((covered) => (target.inert = covered));
		return {
			unmount() {
				stop();
				return round.unmount();
			},
		};
	},
};

describe('a game that plays rounds of the others', () => {
	it('fetches a game ahead and plays a round of it in an element of its own, from the room as that game draws it', async () => {
		const asked: string[] = [];
		const target = { id: 'stage', title: '', inert: false } as HTMLElement;
		const mounted = match.mount(target, { ...context, games, rounds: playerOf(asked) });
		expect(asked).toEqual(['preload quiz', 'play quiz in stage: answer, a round: true']);
		expect(target.title).toBe('Trivia');
		await mounted.unmount();
		expect(asked.at(-1)).toBe('unmount quiz');
	});

	it('is told while a layer of a round covers it', async () => {
		const covered = storeOf(false);
		const target = { id: 'stage', title: '', inert: false } as HTMLElement;
		const mounted = match.mount(target, { ...context, games, rounds: playerOf([], covered) });
		covered.set(true);
		expect(target.inert).toBe(true);
		covered.set(false);
		expect(target.inert).toBe(false);
		await mounted.unmount();
		covered.set(true);
		expect(target.inert).toBe(false);
	});

	it('is the only game whose context gives the way to play a round', () => {
		expectTypeOf<GameContext>().not.toHaveProperty('rounds');
		expectTypeOf<RoundsContext>().toHaveProperty('rounds').toEqualTypeOf<RoundPlayer>();
		// It always gets the other games by name, which it can't play without.
		expectTypeOf<RoundsContext>().toHaveProperty('games').toEqualTypeOf<OtherGames>();
		expectTypeOf<RoundsContext>().toExtend<GameContext>();
	});

	it("can't be mounted with a game's context alone", () => {
		const mountsWithout = (target: HTMLElement): MountedGame[] => [
			// @ts-expect-error: no way to play a round, nor the other games.
			match.mount(target, context),
			// @ts-expect-error: no way to play a round.
			match.mount(target, { ...context, games }),
			// @ts-expect-error: the other games are given, never left out.
			match.mount(target, { ...context, rounds: playerOf([]) }),
		];
		expect(mountsWithout).toBeTypeOf('function');
	});
});

describe('a game played as a round', () => {
	it('is told so by its room, and a game played on its own is not', () => {
		expectTypeOf<GameSnapshot['asRound']>().toEqualTypeOf<boolean | undefined>();
		const round: GameSnapshot = { ...room, asRound: true };
		expect(round.asRound).toBe(true);
		expect(room.asRound ?? false).toBe(false);
	});
});
