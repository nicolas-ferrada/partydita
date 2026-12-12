import { describe, expect, it } from 'vitest';
import { actMessage } from './clientMessages';
import { GAME_ERROR_CODES } from './games';
import type { Action } from './roomActions';
import {
	SHUFFLE_FINISH_ERROR_CODES,
	SHUFFLE_PLACE_POINTS,
	SHUFFLE_SKIP_AFTER_MS,
	SHUFFLE_SKIP_ERROR_CODES,
	shuffleFinish,
	shuffleSkip,
	type ShuffleFinishErrorCode,
	type ShuffleSkipErrorCode,
} from './shuffleActions';

/** The contract's example: round 3 of 5, which the host looks at. */
const view = { stage: 3 };

describe('shuffleSkip', () => {
	it('skips the view’s round, and nothing else', () => {
		expect(shuffleSkip(view)).toEqual({
			type: 'game.skip_game',
			payload: { stage: 3 },
			errors: SHUFFLE_SKIP_ERROR_CODES,
		});
		expect(shuffleSkip({ stage: 1 }).payload).toEqual({ stage: 1 });
		expect(shuffleSkip({ ...view, stages: 5, spinAt: 1 } as typeof view).payload).toEqual({
			stage: 3,
		});
	});

	it('goes without the view’s step, which its round stands for', () => {
		const sent = actMessage(shuffleSkip(view), 'k3j9x0aa');
		expect(sent).toEqual({
			t: 'act',
			cid: 'k3j9x0aa',
			type: 'game.skip_game',
			payload: { stage: 3 },
		});
		expect('at_step' in sent).toBe(false);
	});

	it('may go again once the wheel spun two seconds before, as the contract says', () => {
		expect(SHUFFLE_SKIP_AFTER_MS).toBe(2_000);
	});
});

describe('shuffleFinish', () => {
	it('sends an empty payload', () => {
		expect(shuffleFinish()).toEqual({
			type: 'game.finish',
			payload: {},
			errors: SHUFFLE_FINISH_ERROR_CODES,
		});
	});
});

describe('The Zapping’s points', () => {
	it('give each place the contract’s match points, the last for every lower place', () => {
		expect(SHUFFLE_PLACE_POINTS).toEqual([10, 7, 5, 3, 2, 1]);
	});
});

describe('The Zapping’s actions', () => {
	/** Every action, with what it sends. */
	const ACTIONS: readonly [Action<string>, string, object][] = [
		[shuffleSkip(view), 'game.skip_game', { stage: 3 }],
		[shuffleFinish(), 'game.finish', {}],
	];

	it('each name their type and carry what the contract asks', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action.type).toBe(type);
			expect(action.payload, type).toEqual(payload);
		}
	});

	it('list the codes each may be refused with, as the contract does, in its order', () => {
		expect(shuffleSkip(view).errors).toEqual([
			'not_host',
			'public_room',
			'wrong_phase',
			'bad_payload',
			'stale',
			'too_soon',
		]);
		expect(shuffleFinish().errors).toEqual(['not_in_game', 'not_host', 'wrong_phase']);
		const code: ShuffleSkipErrorCode = 'too_soon';
		// @ts-expect-error: the finish is never refused as too soon.
		const other: ShuffleFinishErrorCode = 'too_soon';
		expect(shuffleSkip(view).errors).toContain(code);
		expect(shuffleFinish().errors).not.toContain(other);
	});

	it('never refuse the skip as from one with no seat: a host who only watches may skip', () => {
		expect(SHUFFLE_SKIP_ERROR_CODES as readonly string[]).not.toContain('not_in_game');
		expect(GAME_ERROR_CODES).toContain('not_in_game');
	});
});
