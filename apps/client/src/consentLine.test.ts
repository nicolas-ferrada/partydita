// The consent's line in English and Spanish: each language's words, read from its locale file, with
// the button's label, the protocol's age and both pages, each once, where the language puts them.
import { LOCALES, translator } from '@partydita/core';
import { CONSENT_MINIMUM_AGE } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { consentLine, type ConsentPart } from './consentLine';

/** The line as a player reads it, each link by its name. */
const read = (parts: readonly ConsentPart[], names: Record<'terms' | 'privacy', string>): string =>
	parts.map((part) => ('text' in part ? part.text : names[part.link])).join('');

describe('consentLine', () => {
	it('says in English what pressing the button confirms, with both pages inline', () => {
		const parts = consentLine({ t: translator('en') }, 'Play');
		expect(parts).toEqual([
			{ text: 'By pressing “Play”, you confirm you’re 14 or older and accept the ' },
			{ link: 'terms' },
			{ text: ' and the ' },
			{ link: 'privacy' },
			{ text: '.' },
		]);
	});

	describe.each(LOCALES)('in %s', (locale) => {
		const t = translator(locale);
		// The line as the locale file writes it, each placeholder left as it is.
		const written = t('consent.line', {
			action: '{action}',
			age: '{age}',
			terms: '{terms}',
			privacy: '{privacy}',
		});

		it('has each placeholder once', () => {
			for (const name of ['action', 'age', 'terms', 'privacy']) {
				expect(written.split(`{${name}}`), name).toHaveLength(2);
			}
		});

		it('names the button, the protocol’s age and both pages, as the language says them', () => {
			for (const action of [t('entry.play'), t('beforeYouPlay.accept')]) {
				const parts = consentLine({ t }, action);
				const names = { terms: t('legal.terms'), privacy: t('legal.privacy') };
				expect(read(parts, names)).toBe(
					t('consent.line', { action, age: CONSENT_MINIMUM_AGE, ...names }),
				);
				expect(read(parts, names)).toContain(action);
				expect(read(parts, names)).toContain(String(CONSENT_MINIMUM_AGE));
				expect(parts.filter((part) => 'link' in part)).toEqual([
					{ link: 'terms' },
					{ link: 'privacy' },
				]);
				expect(parts.every((part) => !('text' in part) || part.text !== '')).toBe(true);
			}
		});
	});
});
