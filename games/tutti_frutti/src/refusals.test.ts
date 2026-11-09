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
import { kit, translatorOf } from './fixtures';
import { refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

/** What each code says, in English, and whether any of them is unexpected. */
function saidOf(codes: readonly string[]): { texts: string[]; unexpected: boolean } {
	const refusals = codes.map(refusalOf);
	return {
		texts: refusals.map((refusal) => sayRefusal(translatorOf(en), kit, refusal)),
		unexpected: refusals.some((refusal) => refusal.kind === 'unexpected'),
	};
}

describe('refusalOf', () => {
	it('says each code the frame’s actions may be refused with in its own words', () => {
		const codes = [...END_GAME_ERROR_CODES, 'not_in_game', 'spectator', 'rate_limited'];
		const { texts, unexpected } = saidOf(codes);
		expect(unexpected).toBe(false);
		expect(new Set(texts).size).toBe(codes.length);
	});

	it('says each code a player’s category may be refused with in its own words', () => {
		const codes = TUTTI_FRUTTI_CATEGORY_ERROR_CODES.filter((code) => !isStale(code));
		const { texts, unexpected } = saidOf(codes);
		expect(unexpected).toBe(false);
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
		const { texts, unexpected } = saidOf(codes);
		expect(unexpected).toBe(false);
		expect(new Set(texts).size).toBe(codes.length);
	});

	it('says each code the result’s Ready and the host’s way back may be refused with in its own words', () => {
		const codes = [
			...new Set([...TUTTI_FRUTTI_READY_ERROR_CODES, ...TUTTI_FRUTTI_HOST_ERROR_CODES]),
		].filter((code) => !isStale(code));
		const { texts, unexpected } = saidOf(codes);
		expect(unexpected).toBe(false);
		expect(new Set(texts).size).toBe(codes.length);
	});

	it('says any other code, as one this app doesn’t know, is unexpected', () => {
		for (const code of ['a_newer_code', 'constructor', '__proto__']) {
			expect(refusalOf(code), code).toEqual({ kind: 'unexpected', code });
		}
	});
});

describe('sayRefusal', () => {
	it('says a category’s name the game doesn’t take with its documented length, in each language', () => {
		const { min, max } = TUTTI_FRUTTI_CATEGORY_NAME;
		for (const texts of [en, es]) {
			const said = sayRefusal(translatorOf(texts), kit, refusalOf('bad_category'));
			expect(said).toContain(` ${min} `);
			expect(said).toContain(` ${max} `);
			expect(said).not.toMatch(/[{}]/);
		}
	});

	it('says every other refusal as its own text, in each language', () => {
		for (const texts of [en, es]) {
			const t = translatorOf(texts);
			const own = [
				['blocked_word', 'refused.blockedWord'],
				['too_late', 'refused.tooLate'],
			] as const;
			for (const [code, text] of own) {
				expect(sayRefusal(t, kit, refusalOf(code)), code).toBe(texts[text]);
			}
		}
	});

	it('says those every game says alike in game-kit’s words, and one that went wrong with its code', () => {
		const t = translatorOf(en);
		expect(sayRefusal(t, kit, refusalOf('not_in_game'))).toBe(kit('kit.refused.notInGame'));
		expect(sayRefusal(t, kit, refusalOf('a_newer_code'))).toBe(
			kit('kit.refused.unexpected', { code: 'a_newer_code' }),
		);
	});
});
