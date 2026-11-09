import { describe, expect, it } from 'vitest';
import { GAME_ERROR_CODES } from './games';
import {
	RATE_BUT,
	RATE_DRAFT,
	RATE_ERROR_CODES,
	RATE_GUESS,
	RATE_GUESS_POINTS,
	rateAskIdea,
	rateDraftBut,
	rateFinish,
	rateGuess,
	rateSetReady,
	rateWriteBut,
	type RateGuessErrorCode,
	type RateWriteErrorCode,
} from './rateActions';
import type { Action } from './roomActions';

/** The but on screen: round 1's second. */
const view = { round: 1, index: 1 };

/** The payload a built action sends, or null when none was built. */
const payloadOf = (action: Action<string> | null) => (action === null ? null : action.payload);

describe('Rate’s documented values', () => {
	it('are the contract’s', () => {
		expect(RATE_BUT).toEqual({ min: 2, max: 80 });
		expect(RATE_DRAFT).toEqual({ max: 160, pauseMs: 1_500 });
		expect(RATE_GUESS).toEqual({ min: 1, max: 10 });
		expect(RATE_GUESS_POINTS).toEqual({ exact: 3, oneAway: 2, twoAway: 1 });
	});

	it('let a draft hold the longest but', () => {
		expect(RATE_DRAFT.max).toBeGreaterThanOrEqual(RATE_BUT.max);
	});
});

describe('rateGuess', () => {
	it('guesses the but on screen, with each whole number in the range', () => {
		expect(rateGuess(view, 7)).toEqual({
			type: 'game.rate',
			payload: { round: 1, index: 1, value: 7 },
			errors: expect.any(Array) as unknown,
		});
		for (let value = RATE_GUESS.min; value <= RATE_GUESS.max; value += 1) {
			expect(payloadOf(rateGuess(view, value)), String(value)).toEqual({
				round: 1,
				index: 1,
				value,
			});
		}
	});

	it('never guesses outside the range, or what isn’t whole', () => {
		const outside = [
			RATE_GUESS.min - 1,
			RATE_GUESS.max + 1,
			0,
			-1,
			11,
			5.5,
			1.0001,
			Number.NaN,
			Number.POSITIVE_INFINITY,
			Number.NEGATIVE_INFINITY,
		];
		for (const value of outside) expect(rateGuess(view, value), String(value)).toBeNull();
		expect(rateGuess(view, '5' as unknown as number)).toBeNull();
	});
});

describe('Rate’s actions', () => {
	/** Every action, with what it sends. */
	const ACTIONS: readonly [Action<string> | null, string, object][] = [
		[
			rateWriteBut(1, 'claps when the plane lands'),
			'game.write',
			{
				round: 1,
				text: 'claps when the plane lands',
			},
		],
		[rateDraftBut(1, 'claps when'), 'game.draft', { round: 1, text: 'claps when' }],
		[rateDraftBut(1, ''), 'game.draft', { round: 1, text: '' }],
		[rateAskIdea(1), 'game.idea', { round: 1 }],
		[rateGuess(view, 9), 'game.rate', { round: 1, index: 1, value: 9 }],
		[rateSetReady(2), 'game.set_ready', { round: 2 }],
		[rateFinish(2), 'game.finish', { round: 2 }],
	];

	it('each name their type and carry their round, and what the contract asks', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action?.type).toBe(type);
			expect(action?.payload, type).toEqual(payload);
		}
	});

	it('may each be refused as from one with no seat, or for a round that is over', () => {
		expect(RATE_ERROR_CODES).toEqual(['not_in_game', 'stale']);
		for (const [action, type] of ACTIONS) {
			for (const code of RATE_ERROR_CODES) expect(action?.errors, type).toContain(code);
		}
		for (const code of RATE_ERROR_CODES) expect(GAME_ERROR_CODES).toContain(code);
	});

	it('list the codes each may be refused with besides, as the contract does', () => {
		const besides = (action: Action<string> | null) =>
			action?.errors.filter((code) => !(RATE_ERROR_CODES as readonly string[]).includes(code));
		expect(besides(rateWriteBut(1, 'x'))).toEqual([
			'too_late',
			'bad_but',
			'no_numbers',
			'blocked_word',
		]);
		expect(besides(rateDraftBut(1, 'x'))).toEqual(['too_late', 'bad_but']);
		expect(besides(rateAskIdea(1))).toEqual(['too_late', 'no_ideas_left']);
		expect(besides(rateGuess(view, 5))).toEqual(['too_late', 'bad_rating', 'own_but']);
		expect(besides(rateSetReady(1))).toEqual(['wrong_phase']);
		expect(besides(rateFinish(1))).toEqual(['not_host', 'wrong_phase']);
		const code: RateGuessErrorCode = 'own_but';
		// @ts-expect-error: a but is never refused as the player's own.
		const other: RateWriteErrorCode = 'own_but';
		expect(rateGuess(view, 5)?.errors).toContain(code);
		expect(rateWriteBut(1, 'x').errors).not.toContain(other);
	});
});
