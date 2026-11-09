import {
	readTwentyOneGame,
	twentyOneTurnAt,
	type TwentyOneGame,
	type TwentyOnePhase,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { VIEWS } from './fixtures';
import { followTurn, hasTurned, turnAwaited } from './turn';

const gameOf = (phase: TwentyOnePhase, change: object = {}): TwentyOneGame => {
	const game = readTwentyOneGame({ phase, view: { ...VIEWS[phase], ...change } });
	if (game === null) throw new Error(phase);
	return game;
};

/** The fixtures' hand settled, and the moment it turns, on the server's clock. */
const RESULT = gameOf('result');
const AT = twentyOneTurnAt(VIEWS.result);

describe('hasTurned', () => {
	it('turns a hand’s result at the protocol’s moment on the server’s clock, not before', () => {
		expect(hasTurned(RESULT, VIEWS.result.revealAt)).toBe(false);
		expect(hasTurned(RESULT, AT - 1)).toBe(false);
		expect(hasTurned(RESULT, AT)).toBe(true);
		expect(hasTurned(RESULT, AT + 4_000)).toBe(true);
	});

	it('turns nothing before the server’s clock is known', () => {
		expect(hasTurned(RESULT, null)).toBe(false);
	});

	it('turns nothing while a hand is played, nor on the podium, whatever the clock', () => {
		// While a hand is played, `revealAt` is still the last hand's, long past.
		expect(hasTurned(gameOf('play'), AT + 60_000)).toBe(false);
		expect(hasTurned(gameOf('game_over'), AT + 60_000)).toBe(false);
		expect(hasTurned(null, AT)).toBe(false);
	});
});

describe('turnAwaited', () => {
	it('is the hand’s turn, in its result', () => {
		expect(turnAwaited(RESULT)).toBe(AT);
	});

	it('is none while a hand is played, on the podium, or with nothing to draw', () => {
		expect(turnAwaited(gameOf('play'))).toBeNull();
		expect(turnAwaited(gameOf('game_over'))).toBeNull();
		expect(turnAwaited(null)).toBeNull();
	});
});

describe('followTurn', () => {
	it('turns the hand as the server’s clock reaches the moment, then a clock moved back keeps it', () => {
		const turn = followTurn();
		expect(turn.of(RESULT, AT - 600)).toBe(false);
		expect(turn.of(RESULT, AT - 1)).toBe(false);
		expect(turn.of(RESULT, AT)).toBe(true);
		// A new estimate moves the clock back: the cards don't turn face down again.
		expect(turn.of(RESULT, AT - 300)).toBe(true);
		expect(turn.of(RESULT, null)).toBe(true);
	});

	it('turns as a clock moved forward reaches the moment, and never on a clock moved back short of it', () => {
		const turn = followTurn();
		expect(turn.of(RESULT, AT - 400)).toBe(false);
		// Moved back further before the moment came: still face down.
		expect(turn.of(RESULT, AT - 900)).toBe(false);
		// Moved forward past it.
		expect(turn.of(RESULT, AT + 250)).toBe(true);
	});

	it('turns a screen that comes after the moment at once, as one that reconnects', () => {
		expect(followTurn().of(RESULT, AT + 2_000)).toBe(true);
	});

	it('turns each hand at its own moment, a hand dealt straight to its result included', () => {
		const turn = followTurn();
		expect(turn.of(RESULT, AT)).toBe(true);
		// Every seat dealt a 21 of two cards: the next hand goes straight to its result, the phase
		// still `result`, and turns at its own moment.
		const next = gameOf('result', { hand: 4, revealAt: VIEWS.result.revealAt + 6_000 });
		const nextAt = twentyOneTurnAt(next.view);
		expect(turn.of(next, nextAt - 1)).toBe(false);
		expect(turn.of(next, nextAt)).toBe(true);
	});

	it('holds no turn into the next hand, nor onto the podium', () => {
		const turn = followTurn();
		expect(turn.of(RESULT, AT)).toBe(true);
		expect(turn.of(gameOf('play', { hand: 4 }), AT + 1_000)).toBe(false);
		expect(turn.of(gameOf('game_over'), AT + 1_000)).toBe(false);
	});
});
