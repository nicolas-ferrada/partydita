import { describe, expect, it } from 'vitest';
import {
	DILEMMA_ERROR_CODES,
	DILEMMA_POINTS,
	dilemmaFinish,
	dilemmaPick,
	type DilemmaHostErrorCode,
	type DilemmaPickErrorCode,
} from './dilemmaActions';
import { GAME_ERROR_CODES } from './games';
import type { Action } from './roomActions';

/** The contract's example: the 4th dilemma, open. */
const view = { index: 3 };

/** The payload a built action sends, or null when none was built. */
const payloadOf = (action: Action<string> | null) => (action === null ? null : action.payload);

describe('dilemmaPick', () => {
	it('picks either option of the view’s dilemma, by its place', () => {
		expect(dilemmaPick(view, 0)).toEqual({
			type: 'game.pick',
			payload: { index: 3, choice: 0 },
			errors: expect.any(Array) as unknown,
		});
		expect(payloadOf(dilemmaPick(view, 1))).toEqual({ index: 3, choice: 1 });
		expect(payloadOf(dilemmaPick({ index: 0 }, 1))).toEqual({ index: 0, choice: 1 });
	});

	it('never picks what isn’t one of the two options', () => {
		const outside = [-1, 2, 3, 0.5, 1.5, Number.NaN, Number.POSITIVE_INFINITY];
		for (const choice of outside) expect(dilemmaPick(view, choice), String(choice)).toBeNull();
		for (const choice of ['0', null, undefined, true]) {
			expect(dilemmaPick(view, choice as unknown as number), String(choice)).toBeNull();
		}
	});
});

describe('Dilemma’s points', () => {
	it('score 1 per other player who picked the same side, as the contract says', () => {
		expect(DILEMMA_POINTS).toEqual({ match: 1 });
	});
});

describe('Dilemma’s actions', () => {
	/** Every action, with what it sends. */
	const ACTIONS: readonly [Action<string> | null, string, object][] = [
		[dilemmaPick(view, 1), 'game.pick', { index: 3, choice: 1 }],
		[dilemmaFinish(), 'game.finish', {}],
	];

	it('each name their type and carry what the contract asks', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action?.type).toBe(type);
			expect(action?.payload, type).toEqual(payload);
		}
	});

	it('may each be refused as from one with no seat', () => {
		for (const [action, type] of ACTIONS) {
			for (const code of DILEMMA_ERROR_CODES) expect(action?.errors, type).toContain(code);
		}
		for (const code of DILEMMA_ERROR_CODES) expect(GAME_ERROR_CODES).toContain(code);
	});

	it('list the codes each may be refused with besides, as the contract does', () => {
		const besides = (action: Action<string> | null) =>
			action?.errors.filter((code) => !(DILEMMA_ERROR_CODES as readonly string[]).includes(code));
		expect(besides(dilemmaPick(view, 0))).toEqual(['too_late', 'stale', 'bad_choice']);
		expect(besides(dilemmaFinish())).toEqual(['not_host', 'wrong_phase']);
		const code: DilemmaPickErrorCode = 'bad_choice';
		// @ts-expect-error: the finish is never refused for its choice.
		const other: DilemmaHostErrorCode = 'bad_choice';
		expect(dilemmaPick(view, 0)?.errors).toContain(code);
		expect(dilemmaFinish().errors).not.toContain(other);
	});
});
