import { describe, expect, it } from 'vitest';
import { GAME_ERROR_CODES } from './games';
import type { Action } from './roomActions';
import {
	TUTTI_FRUTTI_ERROR_CODES,
	tuttiFruttiCallBasta,
	tuttiFruttiFinish,
	tuttiFruttiResultReady,
	tuttiFruttiReviewReady,
	tuttiFruttiSaveAnswers,
	tuttiFruttiSetObjection,
	tuttiFruttiWriteCategory,
} from './tuttiFruttiActions';

const sheet = { animal: 'Monkey', color: '', country: 'Mexico' };

/** Every action, with what it sends, for round 2 and, in the review, category 1. */
const ACTIONS: readonly [Action<string>, string, object][] = [
	[
		tuttiFruttiWriteCategory('Pizza topping'),
		'game.write_category',
		{ round: 0, name: 'Pizza topping' },
	],
	[tuttiFruttiSaveAnswers(2, sheet), 'game.save_answers', { round: 2, answers: sheet }],
	[tuttiFruttiCallBasta(2, sheet), 'game.call_basta', { round: 2, answers: sheet }],
	[
		tuttiFruttiSetObjection(2, 1, 0, true),
		'game.set_objection',
		{ round: 2, index: 1, group: 0, objecting: true },
	],
	[tuttiFruttiReviewReady(2, 1), 'game.set_ready', { round: 2, index: 1 }],
	[tuttiFruttiResultReady(2), 'game.set_ready', { round: 2 }],
	[tuttiFruttiFinish(2), 'game.finish', { round: 2 }],
];

describe('Tutti Frutti’s actions', () => {
	it('each name their type and carry their round, and their category in the review', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action.type).toBe(type);
			expect(action.payload, type).toEqual(payload);
		}
	});

	it('clear an objection by setting it, never by toggling', () => {
		expect(tuttiFruttiSetObjection(2, 1, 2, false).payload).toEqual({
			round: 2,
			index: 1,
			group: 2,
			objecting: false,
		});
	});

	it('may each be refused as from no seat, or too late', () => {
		for (const [action, type] of ACTIONS) {
			for (const code of TUTTI_FRUTTI_ERROR_CODES) expect(action.errors, type).toContain(code);
		}
		for (const code of TUTTI_FRUTTI_ERROR_CODES) expect(GAME_ERROR_CODES).toContain(code);
	});

	it('list the codes each may be refused with besides, as the contract does', () => {
		const besides = (action: Action<string>) =>
			action.errors.filter(
				(code) => !(TUTTI_FRUTTI_ERROR_CODES as readonly string[]).includes(code),
			);
		expect(besides(tuttiFruttiWriteCategory('Pizza'))).toEqual([
			'too_late',
			'blocked_word',
			'bad_category',
		]);
		expect(besides(tuttiFruttiSaveAnswers(2, sheet))).toEqual([
			'too_late',
			'bad_answers',
			'unknown_category',
			'answer_too_long',
		]);
		expect(besides(tuttiFruttiCallBasta(2, sheet))).toEqual([
			'too_late',
			'bad_answers',
			'unknown_category',
			'answer_too_long',
			'basta_disabled',
			'too_early',
			'basta_incomplete',
			'blocked_word',
		]);
		expect(besides(tuttiFruttiSetObjection(2, 1, 0, true))).toEqual([
			'wrong_phase',
			'not_votable',
			'own_answer',
		]);
		expect(besides(tuttiFruttiReviewReady(2, 1))).toEqual(['wrong_phase']);
		expect(besides(tuttiFruttiResultReady(2))).toEqual(['wrong_phase']);
		expect(besides(tuttiFruttiFinish(2))).toEqual(['wrong_phase', 'not_host']);
	});
});
