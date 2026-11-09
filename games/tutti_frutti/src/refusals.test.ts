import {
	END_GAME_ERROR_CODES,
	isErrorCode,
	TUTTI_FRUTTI_BASTA_ERROR_CODES,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { refusalOf } from './refusals';

describe('refusalOf', () => {
	it('says each code the frame’s actions may be refused with in its own words', () => {
		const codes = [...END_GAME_ERROR_CODES, 'not_in_game', 'spectator', 'rate_limited'];
		const texts = codes.map(refusalOf);
		expect(texts).not.toContain('refused.unexpected');
		expect(new Set(texts).size).toBe(codes.length);
	});

	it('says why STOP! wasn’t taken in its own words, where the sheet can be refused', () => {
		const codes = [
			'basta_incomplete',
			'basta_disabled',
			'too_early',
			'too_late',
			'answer_too_long',
		];
		for (const code of codes)
			expect(isErrorCode(TUTTI_FRUTTI_BASTA_ERROR_CODES, code), code).toBe(true);
		const texts = codes.map(refusalOf);
		expect(texts).not.toContain('refused.unexpected');
		expect(new Set(texts).size).toBe(codes.length);
	});

	it('says any other code, as one this app doesn’t know, is unexpected', () => {
		for (const code of ['a_newer_code', 'constructor', '__proto__']) {
			expect(refusalOf(code), code).toBe('refused.unexpected');
		}
	});
});
