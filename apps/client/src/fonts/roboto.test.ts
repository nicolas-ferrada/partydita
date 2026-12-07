// The app's own Roboto, as its stylesheet declares it: every letter of English, Spanish and
// Portuguese, and of the names Latin Extended adds, draws in one of its faces at every weight,
// Regular up to 500 and Bold from 600, as heavy as the production client draws them; each face is a
// woff2 file beside the stylesheet, and text never waits for one.
/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dir = new URL('.', import.meta.url);
const css = readFileSync(new URL('roboto.css', dir), 'utf8');

interface Face {
	readonly descriptors: ReadonlyMap<string, string>;
	readonly weights: readonly [number, number];
	readonly ranges: readonly (readonly [number, number])[];
	readonly sources: readonly string[];
}

const faces: readonly Face[] = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => {
	const descriptors = new Map(
		[...(body ?? '').matchAll(/([a-z-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [
			name ?? '',
			(value ?? '').trim(),
		]),
	);
	const [low = NaN, high = low] = (descriptors.get('font-weight') ?? '').split(/\s+/).map(Number);
	const ranges = (descriptors.get('unicode-range') ?? '').split(',').map((range) => {
		const [from = '', to = from] = range.trim().replace(/^U\+/i, '').split('-');
		return [parseInt(from, 16), parseInt(to, 16)] as const;
	});
	const sources = [...(descriptors.get('src') ?? '').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)]
		.map(([, url]) => url ?? '')
		.filter((url) => url !== '');
	return { descriptors, weights: [low, high], ranges, sources };
});

// Latin-1, which holds every letter and sign of English, Spanish and Portuguese, and Latin
// Extended-A, as in a player's name; with the typographic dashes, quotes, bullet, ellipsis and euro
// the texts use.
const SIGNS = [0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2026, 0x20ac];
const CHARACTERS = [
	...Array.from({ length: 0x7f - 0x20 }, (_, i) => 0x20 + i),
	...Array.from({ length: 0x180 - 0xa0 }, (_, i) => 0xa0 + i),
	...SIGNS,
];

/** The faces the page would draw a character in at a weight: those whose ranges hold both. */
function facesFor(weight: number, character: number): Face[] {
	return faces.filter(
		({ weights: [low, high], ranges }) =>
			weight >= low &&
			weight <= high &&
			ranges.some(([from, to]) => character >= from && character <= to),
	);
}

const hex = (character: number): string => `U+${character.toString(16).toUpperCase()}`;

describe("the app's Roboto", () => {
	it('is Roboto in the normal style, each face a woff2 file beside its stylesheet', () => {
		expect(faces.length).toBeGreaterThan(0);
		for (const { descriptors, sources } of faces) {
			expect(descriptors.get('font-family')).toMatch(/^['"]?Roboto['"]?$/);
			expect(descriptors.get('font-style')).toBe('normal');
			expect(descriptors.get('src')).toMatch(/format\(\s*['"]woff2['"]\s*\)/);
			expect(sources).toHaveLength(1);
			for (const source of sources) {
				expect(source).toMatch(/^\.\/[^/]+\.woff2$/);
				expect(existsSync(new URL(source, dir)), source).toBe(true);
			}
		}
	});

	it('never holds the text back: it shows in the next font until a face comes', () => {
		for (const { descriptors } of faces) expect(descriptors.get('font-display')).toBe('swap');
	});

	it('draws every letter of English, Spanish and Portuguese, and of Latin Extended, at every weight', () => {
		for (const weight of [400, 500, 600, 700, 800, 900]) {
			const missing = CHARACTERS.filter((character) => facesFor(weight, character).length === 0);
			expect(missing.map(hex), `${weight}`).toEqual([]);
		}
	});

	it('draws up to 500 in Regular and from 600 in Bold, as the production client weighs them', () => {
		for (const [weights, file] of [
			[[400, 500], /-400-/],
			[[600, 700, 800, 900], /-700-/],
		] as const) {
			for (const weight of weights) {
				for (const character of CHARACTERS) {
					for (const { sources } of facesFor(weight, character))
						expect(sources[0], `${weight} ${hex(character)}`).toMatch(file);
				}
			}
		}
	});
});
