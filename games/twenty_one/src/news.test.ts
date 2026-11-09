// What the room's news brings from one screen of 21 to the next: a hand dealt, a hand that turned
// face up on this screen, never one a screen came in after, and the game's end.
import { TWENTY_ONE_PHASES, type TwentyOneGame, type TwentyOnePhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { snapshotOf, VIEWS } from './fixtures';
import { dealtBetween, endedBetween, turnedBetween, type Shown } from './news';
import { screenOf } from './screen';

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: TwentyOnePhase, change: object = {}): TwentyOneGame => {
	const game = screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;
	if (game === null) throw new Error(`no ${phase}`);
	return game;
};

/** A screen of `game`, its hand turned face up on it or not. */
const shown = (game: TwentyOneGame | null, turned = false): Shown => ({ game, turned });

describe('dealtBetween', () => {
	it('tells a hand dealt: the next one, as it’s played or straight to its result', () => {
		expect(dealtBetween(gameIn('result', { hand: 2 }), gameIn('play'))).toBe(true);
		expect(dealtBetween(gameIn('result'), gameIn('result', { hand: 4 }))).toBe(true);
	});

	it('tells nothing as the same hand goes on, settles, or the game ends', () => {
		for (const phase of TWENTY_ONE_PHASES)
			expect(dealtBetween(gameIn(phase), gameIn(phase)), phase).toBe(false);
		expect(dealtBetween(gameIn('play'), gameIn('result'))).toBe(false);
		expect(dealtBetween(gameIn('result'), gameIn('game_over'))).toBe(false);
		expect(dealtBetween(gameIn('play'), gameIn('game_over', { hand: 3 }))).toBe(false);
	});
});

describe('turnedBetween', () => {
	it('tells the hand on screen turned on it: shown face down, played or settled, then turned', () => {
		expect(turnedBetween(shown(gameIn('result')), shown(gameIn('result'), true))).toBe(true);
		expect(turnedBetween(shown(gameIn('play')), shown(gameIn('result'), true))).toBe(true);
	});

	it('tells nothing before the turn, nor once it turned, nor after nothing', () => {
		expect(turnedBetween(shown(gameIn('play')), shown(gameIn('result')))).toBe(false);
		expect(turnedBetween(shown(gameIn('result')), shown(gameIn('result')))).toBe(false);
		expect(turnedBetween(shown(gameIn('result'), true), shown(gameIn('result'), true))).toBe(false);
		expect(turnedBetween(shown(null), shown(gameIn('result'), true))).toBe(false);
	});

	it('tells nothing for another hand than the one shown face down', () => {
		expect(turnedBetween(shown(gameIn('play', { hand: 2 })), shown(gameIn('result'), true))).toBe(
			false,
		);
		// A hand dealt straight to its result, after one that turned: it turns at its own moment.
		expect(turnedBetween(shown(gameIn('result'), true), shown(gameIn('result', { hand: 4 })))).toBe(
			false,
		);
		expect(
			turnedBetween(
				shown(gameIn('result', { hand: 4 })),
				shown(gameIn('result', { hand: 4 }), true),
			),
		).toBe(true);
	});
});

describe('endedBetween', () => {
	it('tells the game’s end that came, after a result or cut short mid-hand', () => {
		expect(endedBetween(gameIn('result'), gameIn('game_over'))).toBe(true);
		expect(endedBetween(gameIn('play'), gameIn('game_over', { result: null }))).toBe(true);
	});

	it('tells nothing as the podium shows again, nor before it', () => {
		expect(endedBetween(gameIn('game_over'), gameIn('game_over'))).toBe(false);
		expect(endedBetween(gameIn('play'), gameIn('result'))).toBe(false);
	});
});
