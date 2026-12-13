import { describe, expect, it } from 'vitest';
import { FIRST_MESSAGES, LATER_MESSAGES, MESSAGES } from './dictionaries';
import { LOCALES } from './locale';

/** Read as plain records, so that a key one locale lacks shows here and not only as a type error. */
type Dictionaries = Readonly<Record<string, Readonly<Record<string, string>>>>;
const DICTIONARIES: Dictionaries = MESSAGES;
const ENGLISH = DICTIONARIES.en ?? {};
const PARTS: Readonly<Record<string, Dictionaries>> = {
	'the first screen’s': FIRST_MESSAGES,
	'the later': LATER_MESSAGES,
};

const params = (text: string | undefined): string[] =>
	[...(text ?? '').matchAll(/\{(\w+)\}/g)].map(([, name]) => name ?? '').sort();

describe('the dictionaries', () => {
	it.each(LOCALES)('%s has exactly the English keys', (locale) => {
		expect(Object.keys(DICTIONARIES[locale] ?? {}).sort()).toEqual(Object.keys(ENGLISH).sort());
	});

	it.each(LOCALES)('%s splits its texts as English does, with no key in both parts', (locale) => {
		for (const [part, dictionaries] of Object.entries(PARTS)) {
			expect(Object.keys(dictionaries[locale] ?? {}).sort(), part).toEqual(
				Object.keys(dictionaries.en ?? {}).sort(),
			);
		}
		const later = new Set(Object.keys(LATER_MESSAGES[locale]));
		expect(Object.keys(FIRST_MESSAGES[locale]).filter((key) => later.has(key))).toEqual([]);
	});

	it.each(LOCALES)('%s uses the same parameters as English in every text', (locale) => {
		for (const [key, english] of Object.entries(ENGLISH)) {
			expect(params(DICTIONARIES[locale]?.[key]), key).toEqual(params(english));
		}
	});

	it.each(LOCALES)('%s has no empty text', (locale) => {
		for (const [key, text] of Object.entries(DICTIONARIES[locale] ?? {})) {
			expect(text.trim(), key).not.toBe('');
		}
	});
});
