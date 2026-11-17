import { describe, expect, it } from 'vitest';
import { MESSAGES } from './dictionaries';
import { LOCALES } from './locale';

// Read as plain records, so that a key one locale lacks shows here and not only as a type error.
const DICTIONARIES: Readonly<Record<string, Readonly<Record<string, string>>>> = MESSAGES;
const ENGLISH = DICTIONARIES.en ?? {};

const params = (text: string | undefined): string[] =>
	[...(text ?? '').matchAll(/\{(\w+)\}/g)].map(([, name]) => name ?? '').sort();

describe('the dictionaries', () => {
	it.each(LOCALES)('%s has exactly the English keys', (locale) => {
		expect(Object.keys(DICTIONARIES[locale] ?? {}).sort()).toEqual(Object.keys(ENGLISH).sort());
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
