import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, MOVES, snapshotOf, VIEWS } from './fixtures';
import { entered, isMistake, moveBetween } from './news';
import { screenOf } from './screen';

type Phase = keyof typeof VIEWS;

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
function gameIn(phase: Phase, change: object = {}) {
	const game = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;
	if (game === null) throw new Error(`${phase} doesn't read`);
	return game;
}

const moved = (move: keyof typeof MOVES) => gameIn('turn', MOVES[move]);

describe('entered', () => {
	it('is true for another phase, or another word in the same phase', () => {
		expect(entered(gameIn('turn'), gameIn('word_result'))).toBe(true);
		expect(entered(gameIn('word_result'), gameIn('game_over'))).toBe(true);
		expect(entered(gameIn('word_result'), gameIn('turn', { round: 3, turn: 9 }))).toBe(true);
		expect(entered(gameIn('turn'), gameIn('turn', { round: 3, turn: 9 }))).toBe(true);
	});

	it('is false for the same word in the same phase, a new turn of it included', () => {
		expect(entered(gameIn('turn'), gameIn('turn'))).toBe(false);
		expect(entered(gameIn('turn'), moved('hit'))).toBe(false);
		expect(entered(gameIn('word_result'), gameIn('word_result', { ready: [] }))).toBe(false);
	});
});

describe('moveBetween', () => {
	it('is the move that landed on the same word: a letter, a word risked wrong or the clock', () => {
		for (const move of ['hit', 'miss', 'wrongWord', 'timeout'] as const)
			expect(moveBetween(gameIn('turn'), moved(move)), move).toEqual(MOVES[move].last);
	});

	it('is the latest of several that landed while the screen was away', () => {
		const twice = gameIn('turn', {
			...MOVES.miss,
			turn: 9,
			turnOf: BETO,
			guessed: [...MOVES.miss.guessed, 'p'],
			last: { kind: 'letter', by: ANA, letter: 'p', hits: 1 },
		});
		expect(moveBetween(gameIn('turn'), twice)).toEqual({
			kind: 'letter',
			by: ANA,
			letter: 'p',
			hits: 1,
		});
	});

	it('is none for a turn that passed with no move, as one who left is skipped', () => {
		expect(moveBetween(gameIn('turn'), moved('skipped'))).toBeNull();
	});

	it('is none for the same turn again, as the room opens again on it', () => {
		expect(moveBetween(gameIn('turn'), gameIn('turn'))).toBeNull();
		expect(moveBetween(moved('miss'), moved('miss'))).toBeNull();
	});

	it('is none across words, nor out of the turns', () => {
		const nextWord = gameIn('turn', {
			round: 3,
			turn: 9,
			guessed: ['a', 'e', 'i', 'o', 'u', 'z'],
			misses: 2,
			last: { kind: 'letter', by: CARO, letter: 'z', hits: 0 },
		});
		expect(moveBetween(gameIn('turn'), nextWord)).toBeNull();
		expect(moveBetween(gameIn('turn'), gameIn('word_result'))).toBeNull();
		expect(moveBetween(gameIn('word_result'), gameIn('game_over'))).toBeNull();
	});
});

describe('isMistake', () => {
	it('is every move but a letter that is there and the right word', () => {
		expect(isMistake({ kind: 'letter', by: DANI, letter: 'p', hits: 2 })).toBe(false);
		expect(isMistake({ kind: 'guess', by: DANI, text: 'POLAR BEAR', right: true, points: 6 })).toBe(
			false,
		);
		expect(isMistake({ kind: 'letter', by: DANI, letter: 'z', hits: 0 })).toBe(true);
		expect(
			isMistake({ kind: 'guess', by: DANI, text: 'SOLAR BEAR', right: false, points: 0 }),
		).toBe(true);
		expect(isMistake({ kind: 'timeout', by: DANI })).toBe(true);
	});
});
