import { describe, expect, it } from 'vitest';
import {
	AWARDS_ERROR_CODES,
	awardsFinish,
	awardsNext,
	type AwardsFinishErrorCode,
	type AwardsNextErrorCode,
} from './awardsActions';
import { GAME_ERROR_CODES } from './games';
import type { Action } from './roomActions';

describe('awardsNext', () => {
	it('names the view’s own award, or the intro', () => {
		expect(awardsNext({ index: 3 })).toEqual({
			type: 'game.next',
			payload: { index: 3 },
			errors: expect.any(Array) as unknown,
		});
		expect(awardsNext({ index: 0 }).payload).toEqual({ index: 0 });
		expect(awardsNext({ index: -1 }).payload).toEqual({ index: -1 });
	});

	it('sends nothing of the view but its index', () => {
		const view = { index: 3, total: 8, shownAt: 1767226000000, revealAt: 1767226002500 };
		expect(awardsNext(view).payload).toEqual({ index: 3 });
	});
});

describe('the awards’ actions', () => {
	/** Every action, with what it sends. */
	const ACTIONS: readonly [Action<string>, string, object][] = [
		[awardsNext({ index: 3 }), 'game.next', { index: 3 }],
		[awardsFinish(), 'game.finish', {}],
	];

	it('each name their type and carry what the contract asks', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action.type).toBe(type);
			expect(action.payload, type).toEqual(payload);
		}
	});

	it('may each be refused as from one who isn’t the host', () => {
		for (const [action, type] of ACTIONS) {
			for (const code of AWARDS_ERROR_CODES) expect(action.errors, type).toContain(code);
		}
		expect(AWARDS_ERROR_CODES).toEqual(['not_host']);
		for (const code of AWARDS_ERROR_CODES) expect(GAME_ERROR_CODES).toContain(code);
	});

	it('list the codes each may be refused with besides, as the contract does', () => {
		const besides = (action: Action<string>) =>
			action.errors.filter((code) => !(AWARDS_ERROR_CODES as readonly string[]).includes(code));
		expect(besides(awardsNext({ index: -1 }))).toEqual(['wrong_phase', 'stale', 'too_soon']);
		expect(besides(awardsFinish())).toEqual(['wrong_phase']);
		const code: AwardsNextErrorCode = 'too_soon';
		// @ts-expect-error: the finish is never too soon.
		const other: AwardsFinishErrorCode = 'too_soon';
		expect(awardsNext({ index: 0 }).errors).toContain(code);
		expect(awardsFinish().errors).not.toContain(other);
	});
});
