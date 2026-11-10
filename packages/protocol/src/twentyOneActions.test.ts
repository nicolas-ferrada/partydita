import { describe, expect, it } from 'vitest';
import { GAME_ERROR_CODES } from './games';
import type { Action } from './roomActions';
import {
	TWENTY_ONE_ERROR_CODES,
	TWENTY_ONE_VOTES,
	twentyOneFinish,
	twentyOneHit,
	twentyOneStand,
	twentyOneVoteHand,
	twentyOneVoteKey,
	type TwentyOneDecisionErrorCode,
	type TwentyOneHostErrorCode,
} from './twentyOneActions';

/** The contract's example: hand 3, being played. */
const view = { hand: 3 };

describe('twentyOneHit and twentyOneStand', () => {
	it('decide on the view’s hand', () => {
		expect(twentyOneHit(view)).toEqual({
			type: 'game.hit',
			payload: { hand: 3 },
			errors: expect.any(Array) as unknown,
		});
		expect(twentyOneStand(view)).toEqual({
			type: 'game.stand',
			payload: { hand: 3 },
			errors: expect.any(Array) as unknown,
		});
		expect(twentyOneHit({ hand: 1 }).payload).toEqual({ hand: 1 });
		expect(twentyOneStand({ hand: 15 }).payload).toEqual({ hand: 15 });
	});

	it('send the view’s hand and nothing else of it', () => {
		const whole = { ...view, totalHands: 10, double: true, playEndsAt: 1794012321000 };
		expect(twentyOneHit(whole).payload).toEqual({ hand: 3 });
		expect(twentyOneStand(whole).payload).toEqual({ hand: 3 });
	});
});

describe('21’s actions', () => {
	/** Every action, with what it sends. */
	const ACTIONS: readonly [Action<string>, string, object][] = [
		[twentyOneHit(view), 'game.hit', { hand: 3 }],
		[twentyOneStand(view), 'game.stand', { hand: 3 }],
		[twentyOneFinish(), 'game.finish', {}],
	];

	it('each name their type and carry what the contract asks', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action.type).toBe(type);
			expect(action.payload, type).toEqual(payload);
		}
	});

	it('may each be refused as from one with no seat', () => {
		for (const [action, type] of ACTIONS) {
			for (const code of TWENTY_ONE_ERROR_CODES) expect(action.errors, type).toContain(code);
		}
		for (const code of TWENTY_ONE_ERROR_CODES) expect(GAME_ERROR_CODES).toContain(code);
	});

	it('list the codes each may be refused with besides, as the contract does', () => {
		const besides = (action: Action<string>) =>
			action.errors.filter((code) => !(TWENTY_ONE_ERROR_CODES as readonly string[]).includes(code));
		expect(besides(twentyOneHit(view))).toEqual(['stale', 'too_late', 'done']);
		expect(besides(twentyOneStand(view))).toEqual(['stale', 'too_late', 'done']);
		expect(besides(twentyOneFinish())).toEqual(['not_host', 'wrong_phase']);
		const code: TwentyOneDecisionErrorCode = 'done';
		// @ts-expect-error: the finish is never refused for a hand that is done.
		const other: TwentyOneHostErrorCode = 'done';
		expect(twentyOneHit(view).errors).toContain(code);
		expect(twentyOneFinish().errors).not.toContain(other);
	});
});

describe('the audience’s votes on its seat’s decisions', () => {
	it('count a hit, then a stand, as the room counts them', () => {
		expect(TWENTY_ONE_VOTES).toEqual(['hit', 'stand']);
	});

	it('are kept under the hand and the seat’s card count as the decision opened', () => {
		expect(twentyOneVoteKey(3, 2)).toBe('3:2');
		expect(twentyOneVoteKey(12, 5)).toBe('12:5');
	});

	it('name the hand they’re on', () => {
		expect(twentyOneVoteHand('3:2')).toBe(3);
		expect(twentyOneVoteHand('12:5')).toBe(12);
		expect(twentyOneVoteHand(twentyOneVoteKey(7, 4))).toBe(7);
	});

	it('name no hand where a key is off that shape', () => {
		for (const key of ['', '3', '3:', ':2', '03:2', '3:02', '3:2:1', 'v3', 'a:2', '3:b', ' 3:2']) {
			expect(twentyOneVoteHand(key), key).toBeNull();
		}
	});
});
