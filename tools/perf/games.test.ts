import {
	GAME_IDS,
	readAwardsGame,
	readCambioGame,
	readCambioPrivate,
	readDilemmaGame,
	readDilemmaPrivate,
	readDoodleChainGame,
	readDoodleChainPrivate,
	readHiddenWordGame,
	readImpostorGame,
	readImpostorPrivate,
	readQuizGame,
	readQuizPrivate,
	readRateGame,
	readRatePrivate,
	readShuffleGame,
	readTuttiFruttiGame,
	readTuttiFruttiPrivate,
	readTwentyOneGame,
	readTwentyOnePrivate,
	SHUFFLE_WHEEL,
	type GameId,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { GAME_OVERS, GAMES } from './games.ts';

const PLAYERS = ['p-me', ...Array.from({ length: 11 }, (_, i) => `@bot:${i + 1}`)];
const NOW = 1_762_520_000_000;

// How the app reads each game's views, which throw on one off its shape. A game with no private
// view takes none.
const READERS: Readonly<
	Record<
		GameId,
		{ game: (game: { phase: string; view: unknown }) => unknown; own?: (own: unknown) => unknown }
	>
> = {
	shuffle: { game: readShuffleGame },
	impostor: { game: readImpostorGame, own: readImpostorPrivate },
	tutti_frutti: { game: readTuttiFruttiGame, own: readTuttiFruttiPrivate },
	rate: { game: readRateGame, own: readRatePrivate },
	dilemma: { game: readDilemmaGame, own: readDilemmaPrivate },
	hidden_word: { game: readHiddenWordGame },
	quiz: { game: readQuizGame, own: readQuizPrivate },
	twenty_one: { game: readTwentyOneGame, own: readTwentyOnePrivate },
	doodle_chain: { game: readDoodleChainGame, own: readDoodleChainPrivate },
	awards: { game: readAwardsGame },
	cambio: { game: readCambioGame, own: readCambioPrivate },
};

describe('the games the check runs', () => {
	it('are every game the API has', () => {
		expect(Object.keys(GAMES).sort()).toEqual([...GAME_IDS].sort());
	});

	it.each(GAME_IDS)('runs %s with views the app reads', (id) => {
		const run = GAMES[id]?.(PLAYERS, NOW);
		expect(run?.id).toBe(id);
		if (!run) return;
		const { game, own } = READERS[id];
		expect(game({ phase: run.phase, view: run.view })).not.toBeNull();
		if (own) expect(own(run.own)).not.toBeNull();
		else expect(run.own).toBeNull();
	});

	it('seats every player', () => {
		for (const id of GAME_IDS) {
			const view = GAMES[id]?.(PLAYERS, NOW).view as { players?: unknown; names?: object };
			expect(view.players ?? Object.keys(view.names ?? {})).toEqual(PLAYERS);
		}
	});

	it("spins the Zapping's wheel over every game it plays", () => {
		const view = GAMES['shuffle']?.(PLAYERS, NOW).view as { pool: unknown };
		expect(view.pool).toEqual([...SHUFFLE_WHEEL]);
	});
});

describe('the games’ ends the check runs', () => {
	it('end every game the API has', () => {
		expect(Object.keys(GAME_OVERS).sort()).toEqual([...GAME_IDS].sort());
	});

	it.each(GAME_IDS)(
		'ends %s with views the app reads, everyone scored and the player first',
		(id) => {
			const run = GAME_OVERS[id]?.(PLAYERS, NOW);
			expect(run?.id).toBe(id);
			if (!run) return;
			const { game, own } = READERS[id];
			expect(game({ phase: run.phase, view: run.view })).not.toBeNull();
			if (own) expect(own(run.own)).not.toBeNull();
			const view = run.view as { scores?: Record<string, number>; table?: { points: number }[] };
			const totals = view.scores
				? Object.values(view.scores)
				: (view.table ?? []).map((row) => row.points);
			expect(totals).toHaveLength(PLAYERS.length);
			expect(totals.every((total) => total > 0)).toBe(true);
			expect(Math.max(...totals)).toBe(totals[0]);
		},
	);
});
