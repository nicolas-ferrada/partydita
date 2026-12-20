import { describe, expect, it } from 'vitest';
import {
	DOODLE_DRAFT,
	DOODLE_DRAWING_MAX_BYTES,
	DOODLE_TEXT,
	doodleAskIdea,
	doodleDone,
	doodleDraft,
	doodleFinish,
	doodleHide,
	doodleLike,
	doodleNext,
	doodleReport,
	type DoodleLikeErrorCode,
} from './doodleChainActions';
import {
	DOODLE_CHAIN_TIME_SCALES,
	readDoodleChainOptions,
	selectDoodleChain,
} from './doodleChainOptions';
import { ProtocolError } from './parse';

describe('Garabato en cadena’s actions', () => {
	it('take the contract’s values', () => {
		expect(DOODLE_TEXT).toEqual({ min: 3, max: 60 });
		expect(DOODLE_DRAFT).toEqual({ max: 120, pauseMs: 1500 });
		// 16 KB of bytes, 21,848 characters of base64 with its padding.
		expect(DOODLE_DRAWING_MAX_BYTES).toBe(16_384);
		expect(Math.ceil(DOODLE_DRAWING_MAX_BYTES / 3) * 4).toBe(21_848);
	});

	it('send a turn’s text or drawing, as a draft or delivered, with the turn it’s for', () => {
		expect(doodleDraft(0, { text: 'a cat' })).toMatchObject({
			type: 'game.draft',
			payload: { turn: 0, text: 'a cat' },
		});
		expect(doodleDone(1, { drawing: 'AQA=' })).toMatchObject({
			type: 'game.done',
			payload: { turn: 1, drawing: 'AQA=' },
		});
		expect(doodleDraft(1, { drawing: 'AQA=' }).errors).toContain('bad_drawing');
		expect(doodleDone(2, { text: 'a cat' }).errors).toEqual([
			'not_in_game',
			'wrong_phase',
			'stale',
			'too_late',
			'bad_text',
			'blocked_word',
			'bad_drawing',
		]);
		expect(doodleDraft(2, { text: '' }).errors).not.toContain('blocked_word');
	});

	it('ask for an idea, hurry the reveal, give a "me encanta" and leave the podium', () => {
		expect(doodleAskIdea(0)).toMatchObject({ type: 'game.idea', payload: { turn: 0 } });
		expect(doodleAskIdea(0).errors).toContain('no_ideas_left');
		expect(doodleNext(2, 1)).toMatchObject({ type: 'game.next', payload: { album: 2, step: 1 } });
		expect(doodleNext(2, 1).errors).toContain('not_host');
		expect(doodleLike(2, 3)).toMatchObject({ type: 'game.like', payload: { album: 2, step: 3 } });
		const own: DoodleLikeErrorCode = 'own_step';
		expect(doodleLike(2, 3).errors).toContain(own);
		expect(doodleFinish()).toEqual({
			type: 'game.finish',
			errors: ['not_in_game', 'wrong_phase', 'stale', 'not_host'],
		});
	});

	it('hide a drawing for the host, and report one as the room’s report, with no reason', () => {
		expect(doodleHide(1, 3)).toEqual({
			type: 'game.hide',
			payload: { album: 1, step: 3 },
			errors: ['not_in_game', 'wrong_phase', 'stale', 'not_host', 'bad_step'],
		});
		expect(doodleReport('1:3')).toEqual({
			type: 'room.report',
			payload: { drawing: '1:3' },
			errors: ['bad_target'],
		});
	});
});

describe('Garabato en cadena’s options', () => {
	it('take the contract’s time scales', () => {
		expect(DOODLE_CHAIN_TIME_SCALES).toEqual([1, 1.5, 2]);
	});

	it('pick the game at its defaults, or with a time scale the server takes', () => {
		expect(selectDoodleChain()).toMatchObject({
			type: 'room.select_game',
			payload: { gameId: 'doodle_chain', options: {} },
		});
		expect(selectDoodleChain({ timeScale: 1.5 })?.payload).toEqual({
			gameId: 'doodle_chain',
			options: { timeScale: 1.5 },
		});
		expect(selectDoodleChain({ timeScale: 3 })).toBeNull();
	});

	it('read as the room holds them', () => {
		expect(readDoodleChainOptions({ timeScale: 2, newer: true })).toEqual({ timeScale: 2 });
		expect(() => readDoodleChainOptions({})).toThrow(ProtocolError);
	});
});
