import { isStale } from '@partydita/game-kit';
import {
	END_GAME_ERROR_CODES,
	isErrorCode,
	TUTTI_FRUTTI_BASTA_ERROR_CODES,
	TUTTI_FRUTTI_CATEGORY_ERROR_CODES,
	TUTTI_FRUTTI_CATEGORY_NAME,
	TUTTI_FRUTTI_HOST_ERROR_CODES,
	TUTTI_FRUTTI_READY_ERROR_CODES,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { translatorOf } from './fixtures';
import { refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

describe('refusalOf', () => {
	it('says each code the frame’s actions may be refused with in its own words', () => {
		const codes = [...END_GAME_ERROR_CODES, 'not_in_game', 'spectator', 'rate_limited'];
		const texts = codes.map(refusalOf);
		expect(texts).not.toContain('refused.unexpected');
		expect(new Set(texts).size).toBe(codes.length);
	});

	it('says each code a player’s category may be refused with in its own words', () => {
		const codes = TUTTI_FRUTTI_CATEGORY_ERROR_CODES.filter((code) => !isStale(code));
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

	it('says each code the result’s Ready and the host’s way back may be refused with in its own words', () => {
		const codes = [
			...new Set([...TUTTI_FRUTTI_READY_ERROR_CODES, ...TUTTI_FRUTTI_HOST_ERROR_CODES]),
		].filter((code) => !isStale(code));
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

describe('sayRefusal', () => {
	it('says a category’s name the game doesn’t take with its documented length, in each language', () => {
		const { min, max } = TUTTI_FRUTTI_CATEGORY_NAME;
		for (const texts of [en, es]) {
			const said = sayRefusal(translatorOf(texts), refusalOf('bad_category'));
			expect(said).toContain(` ${min} `);
			expect(said).toContain(` ${max} `);
			expect(said).not.toMatch(/[{}]/);
		}
	});

	it('says every other refusal as its own text, in each language', () => {
		for (const texts of [en, es]) {
			const t = translatorOf(texts);
			for (const code of ['blocked_word', 'too_late', 'not_in_game', 'a_newer_code']) {
				const text = refusalOf(code);
				expect(sayRefusal(t, text), code).toBe(texts[text]);
			}
		}
	});
});
