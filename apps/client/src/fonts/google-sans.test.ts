// The app's Google Sans, as its stylesheet declares it: Medium, a woff2 file beside it, never the
// device's own, text never waiting for it, and holding every letter of Google's button's texts, in
// every language the app speaks, whatever the button does.
/// <reference types="node" />
import { LOCALES, translator } from '@partydita/core';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROVIDER_BUTTON_TEXTS, PROVIDER_NAMES } from '../providers';

const dir = new URL('.', import.meta.url);
const css = readFileSync(new URL('google-sans.css', dir), 'utf8');
const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(
	([, body]) =>
		new Map(
			[...(body ?? '').matchAll(/([a-z-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [
				name ?? '',
				(value ?? '').trim(),
			]),
		),
);

const ranges = (faces[0]?.get('unicode-range') ?? '').split(',').map((range) => {
	const [from = '', to = from] = range.trim().replace(/^U\+/i, '').split('-');
	return [parseInt(from, 16), parseInt(to, 16)] as const;
});

const inRange = (character: number): boolean =>
	ranges.some(([from, to]) => character >= from && character <= to);

describe("the app's Google Sans", () => {
	it('is one face, Google Sans Medium, a woff2 file beside its stylesheet', () => {
		expect(faces).toHaveLength(1);
		const [face] = faces;
		expect(face?.get('font-family')).toMatch(/^['"]?Google Sans['"]?$/);
		expect(face?.get('font-style')).toBe('normal');
		expect(face?.get('font-weight')).toBe('500');
		const sources = [...(face?.get('src') ?? '').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)];
		expect(sources).toHaveLength(1);
		expect(face?.get('src')).toMatch(/format\(\s*['"]woff2['"]\s*\)/);
		expect(face?.get('src')).not.toMatch(/local\(/);
		const file = sources[0]?.[1] ?? '';
		expect(file).toMatch(/^\.\/[^/]+\.woff2$/);
		expect(existsSync(new URL(file, dir)), file).toBe(true);
	});

	it('never holds the text back: it shows in the next font until the face comes', () => {
		expect(faces[0]?.get('font-display')).toBe('swap');
	});

	it.each(LOCALES)('holds every letter of Google’s button’s texts, in %s', (locale) => {
		const t = translator(locale);
		for (const key of Object.values(PROVIDER_BUTTON_TEXTS.google)) {
			const text = t(key, { provider: t(PROVIDER_NAMES.google) });
			const missing = [...text].filter((character) => !inRange(character.codePointAt(0) ?? 0));
			expect(missing, text).toEqual([]);
		}
	});
});
