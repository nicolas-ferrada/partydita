// What "Your profile" says of becoming a founder, in English and Spanish, the Spanish built from its
// locale file's keys, with the protocol's founders' level: how far a player who isn't one is, only
// while the server still makes founders, and the beta's notice, for everyone then.
import { LOCALES, translator } from '@partydita/core';
import { FOUNDERS_LEVEL } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { betaNotice, founderProgress } from './founders';

const at = (level: number, founder: boolean, foundersOpen: boolean) => ({
	level: { level },
	founder,
	foundersOpen,
});

describe.each(LOCALES)('becoming a founder, in %s', (locale) => {
	const i18n = { t: translator(locale) };
	const t = translator(locale);

	it('says how far a player who isn’t a founder is, while the server makes founders', () => {
		expect(founderProgress(i18n, at(3, false, true))).toBe(
			t('profile.founderProgress', { level: 3, goal: FOUNDERS_LEVEL }),
		);
		expect(founderProgress(i18n, at(1, false, true))).toBe(
			t('profile.founderProgress', { level: 1, goal: FOUNDERS_LEVEL }),
		);
	});

	it('never says a level past the founders’ one', () => {
		expect(founderProgress(i18n, at(FOUNDERS_LEVEL + 3, false, true))).toBe(
			t('profile.founderProgress', { level: FOUNDERS_LEVEL, goal: FOUNDERS_LEVEL }),
		);
	});

	it('says nothing to a founder, nor once the server makes no more', () => {
		expect(founderProgress(i18n, at(7, true, true))).toBeUndefined();
		expect(founderProgress(i18n, at(3, false, false))).toBeUndefined();
		expect(founderProgress(i18n, at(7, true, false))).toBeUndefined();
	});

	it('shows the beta’s notice to everyone while the server makes founders, with its level', () => {
		const notice = t('profile.beta', { level: FOUNDERS_LEVEL });
		expect(betaNotice(i18n, { foundersOpen: true })).toBe(notice);
		expect(notice).toContain(String(FOUNDERS_LEVEL));
		expect(betaNotice(i18n, { foundersOpen: false })).toBeUndefined();
	});
});

describe('the founder’s lines, in English', () => {
	it('read as the production client’s', () => {
		const i18n = { t: translator('en') };
		expect(founderProgress(i18n, at(3, false, true))).toBe('Founder: level 3 of 5');
		expect(betaNotice(i18n, { foundersOpen: true })).toBe(
			'Beta · progress resets at launch. Reach level 5 before then, with an account, and you’re a Founder for good',
		);
	});
});
