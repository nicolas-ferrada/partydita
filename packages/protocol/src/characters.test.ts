import { describe, expect, it } from 'vitest';
import {
	CHARACTER_ACCENTS,
	CHARACTER_ACCESSORIES,
	CHARACTER_BODIES,
	characterKey,
	readCharacterKey,
	type Character,
	type CharacterKey,
} from './characters';

const LUNA: Character = { body: 'pink', accessory: 'bow', accent: 'white' };

describe('characterKey', () => {
	it('joins the three names with dots', () => {
		expect(characterKey(LUNA)).toBe('pink.bow.white');
		expect(characterKey({ body: 'teal', accessory: 'none', accent: 'dark' })).toBe(
			'teal.none.dark',
		);
	});

	it('builds a key for every name on the lists', () => {
		for (const body of CHARACTER_BODIES) {
			for (const accessory of CHARACTER_ACCESSORIES) {
				for (const accent of CHARACTER_ACCENTS) {
					const key = characterKey({ body, accessory, accent });
					expect(key).toBe(`${body}.${accessory}.${accent}`);
					expect(readCharacterKey(key)).toEqual({ body, accessory, accent });
				}
			}
		}
	});

	it('never builds a key with a name off the lists', () => {
		const off = (character: Record<keyof Character, string>): CharacterKey | null =>
			characterKey(character as Character);
		expect(off({ ...LUNA, body: 'purple' })).toBeNull();
		expect(off({ ...LUNA, accessory: 'mask' })).toBeNull();
		expect(off({ ...LUNA, accent: 'gold' })).toBeNull();
		expect(off({ ...LUNA, body: 'pink.bow' })).toBeNull();
		expect(off({ ...LUNA, accent: '' })).toBeNull();
		// @ts-expect-error: a key's names come from the lists.
		const key: CharacterKey = 'purple.bow.white';
		expect(readCharacterKey(key)).toBeNull();
	});
});

describe('readCharacterKey', () => {
	it('reads the three names', () => {
		expect(readCharacterKey('pink.bow.white')).toEqual(LUNA);
		expect(readCharacterKey('lime.none.sky')).toEqual({
			body: 'lime',
			accessory: 'none',
			accent: 'sky',
		});
	});

	it('reads none for null, a key off the shape, or a name off the lists', () => {
		const none = [
			null,
			'',
			'pink',
			'pink.bow',
			'pink.bow.white.extra',
			'Pink.bow.white',
			'pink.bow.gold',
			'purple.bow.white',
			'pink.mask.white',
			'pink..white',
			' pink.bow.white',
			'c:pink.bow.white',
		];
		for (const key of none) expect(readCharacterKey(key)).toBeNull();
	});
});
