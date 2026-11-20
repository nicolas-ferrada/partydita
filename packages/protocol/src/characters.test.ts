import { describe, expect, it } from 'vitest';
import {
	CHARACTER_ACCENTS,
	CHARACTER_ACCESSORIES,
	CHARACTER_BODIES,
	CHARACTER_FACES,
	CHARACTER_NECKS,
	CHARACTER_PATTERNS,
	characterKey,
	readCharacterKey,
	type Character,
	type CharacterKey,
} from './characters';

const LUNA: Character = { body: 'pink', accessory: 'bow', accent: 'white' };

describe('the lists', () => {
	it('are the contract’s', () => {
		expect(CHARACTER_ACCESSORIES).toEqual([
			'none',
			'beanie',
			'cap',
			'tophat',
			'straw',
			'headphones',
			'bow',
			'flower',
			'crown',
			'party',
			'cat',
			'chullo',
			'flowers',
			'vueltiao',
			'pinata',
			'detective',
			'wizard',
			'grad',
			'laurel',
			'santa',
		]);
		expect(CHARACTER_ACCENTS).toContain('gold');
		expect(CHARACTER_FACES).toEqual(['none', 'glasses', 'nose', 'hearts', 'mustache', 'mask']);
		expect(CHARACTER_NECKS).toEqual(['none', 'scarf', 'bandana', 'poncho', 'medal']);
		expect(CHARACTER_PATTERNS).toEqual(['none', 'belly', 'stripes', 'dots']);
	});
});

describe('characterKey', () => {
	it('joins the three names with dots', () => {
		expect(characterKey(LUNA)).toBe('pink.bow.white');
		expect(characterKey({ body: 'teal', accessory: 'none', accent: 'dark' })).toBe(
			'teal.none.dark',
		);
	});

	it('then the slots it wears, in their order, and none of the rest', () => {
		expect(characterKey({ ...LUNA, pattern: 'stripes', face: 'nose', neck: 'poncho' })).toBe(
			'pink.bow.white.face=nose.neck=poncho.pattern=stripes',
		);
		expect(characterKey({ ...LUNA, face: 'none', neck: 'scarf', pattern: 'none' })).toBe(
			'pink.bow.white.neck=scarf',
		);
	});

	it('builds a key for every name on the lists, and reads it back', () => {
		for (const body of CHARACTER_BODIES) {
			for (const accessory of CHARACTER_ACCESSORIES) {
				for (const accent of CHARACTER_ACCENTS) {
					const key = characterKey({ body, accessory, accent });
					expect(key).toBe(`${body}.${accessory}.${accent}`);
					expect(readCharacterKey(key)).toEqual({ body, accessory, accent });
				}
			}
		}
		for (const face of CHARACTER_FACES) {
			for (const neck of CHARACTER_NECKS) {
				for (const pattern of CHARACTER_PATTERNS) {
					const key = characterKey({ ...LUNA, face, neck, pattern });
					const read = readCharacterKey(key);
					expect(read?.face ?? 'none').toBe(face);
					expect(read?.neck ?? 'none').toBe(neck);
					expect(read?.pattern ?? 'none').toBe(pattern);
				}
			}
		}
	});

	it('never builds a key with a name off the lists', () => {
		const off = (character: Record<string, string>): CharacterKey | null =>
			characterKey(character as unknown as Character);
		expect(off({ ...LUNA, body: 'purple' })).toBeNull();
		expect(off({ ...LUNA, accessory: 'glasses' })).toBeNull();
		expect(off({ ...LUNA, accent: 'silver' })).toBeNull();
		expect(off({ ...LUNA, face: 'scarf' })).toBeNull();
		expect(off({ ...LUNA, pattern: 'plaid' })).toBeNull();
		expect(off({ ...LUNA, body: 'pink.bow' })).toBeNull();
		expect(off({ ...LUNA, accent: '' })).toBeNull();
	});
});

describe('readCharacterKey', () => {
	it('reads the three names, and the slots worn', () => {
		expect(readCharacterKey('pink.bow.white')).toEqual(LUNA);
		expect(readCharacterKey('lime.chullo.gold.face=mask.pattern=dots')).toEqual({
			body: 'lime',
			accessory: 'chullo',
			accent: 'gold',
			face: 'mask',
			pattern: 'dots',
		});
	});

	it('reads a newer server’s key part by part, keeping what it knows', () => {
		expect(readCharacterKey('pink.jetpack.white')).toEqual({ ...LUNA, accessory: 'none' });
		expect(readCharacterKey('pink.bow.silver')).toEqual({ ...LUNA, accent: 'white' });
		expect(readCharacterKey('pink.bow.white.face=monocle.neck=scarf')).toEqual({
			...LUNA,
			neck: 'scarf',
		});
		expect(readCharacterKey('pink.bow.white.feet=boots.pattern=dots')).toEqual({
			...LUNA,
			pattern: 'dots',
		});
		expect(readCharacterKey('pink.bow.white.extra')).toEqual(LUNA);
		expect(readCharacterKey('pink.bow.white.face=none')).toEqual(LUNA);
	});

	it('reads none for null, a body it doesn’t know, or a key off the shape', () => {
		const none = [
			null,
			'',
			'pink',
			'pink.bow',
			'Pink.bow.white',
			'purple.bow.white',
			' pink.bow.white',
			'c:pink.bow.white',
		];
		for (const key of none) expect(readCharacterKey(key)).toBeNull();
	});
});
