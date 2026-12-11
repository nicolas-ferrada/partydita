import { characterKey, readCharacterKey } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import { designFor } from './character';
import {
	ACCESSORIES,
	FACES,
	MOUTHS,
	mouthOf,
	NECKS,
	PATTERNS,
	PLAYER,
	sameWear,
	walkerDesigns,
	type Design,
} from './design';

/** The looks of the characters in Partydita's videos, in the order the first walkers wear them. */
const VIDEO_LOOKS = [
	'pink.party.gold.face=hearts.pattern=dots',
	'sky.vueltiao.dark.face=mustache.neck=poncho',
	'mint.flower.pink.neck=scarf',
	'orange.cap.sky.face=glasses',
	'lilac.crown.gold.face=glasses.neck=medal',
	'lilac.chullo.white.neck=scarf.pattern=belly',
];

describe('walkerDesigns', () => {
	it("dresses the first six in the videos' looks, in order, as a member in each would be", () => {
		const walkers = walkerDesigns(6, createRandom(1));
		VIDEO_LOOKS.forEach((key, i) => {
			const character = readCharacterKey(key);
			// The app reads each key whole: nothing in it is dropped or taken for another.
			expect(character && characterKey(character)).toBe(key);
			const walker = walkers[i];
			expect(walker && sameWear(walker, designFor('anyone', character))).toBe(true);
		});
	});

	// The performance check's plaza strolls 18, and measures what they wear.
	it('wears, among the first 18, every accessory but the player’s bow, every face, neck and pattern, and every mouth', () => {
		const first = walkerDesigns(18, createRandom(1));
		const missing = <T>(names: readonly T[], of: (design: Design) => T | null | undefined): T[] =>
			names.filter((name) => !first.some((design) => of(design) === name));
		expect(missing(ACCESSORIES, (d) => d.accessory)).toEqual([PLAYER.accessory]);
		expect(missing(FACES, (d) => d.face)).toEqual([]);
		expect(missing(NECKS, (d) => d.neck)).toEqual([]);
		expect(missing(PATTERNS, (d) => d.pattern)).toEqual([]);
		expect(missing(MOUTHS, (d) => mouthOf(d.mood))).toEqual([]);
	});

	it('gives no two of the first 18 the same look', () => {
		const first = walkerDesigns(18, createRandom(1));
		first.forEach((a, i) => {
			for (const b of first.slice(i + 1)) expect(sameWear(a, b)).toBe(false);
		});
	});

	it('picks the rest by chance, the same for the same seed', () => {
		expect(walkerDesigns(40, createRandom(9))).toEqual(walkerDesigns(40, createRandom(9)));
		expect(walkerDesigns(40, createRandom(9))).toHaveLength(40);
	});
});
