import {
	CHARACTER_ACCENTS,
	CHARACTER_ACCESSORIES,
	CHARACTER_BODIES,
	CHARACTER_FREE_ACCESSORIES,
	characterKey,
	type Character,
	type CharacterAccessory,
} from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import {
	ACCENT_COLORS,
	ACCESSORY_OF,
	BODY_COLORS,
	characterFor,
	designFor,
	portraitDesign,
	sameCharacter,
} from './character';
import { ACCESSORIES, PLAYER } from './design';

// A screen without the plaza draws the same choices from this module, so Three.js must never be
// among what it brings: here, importing Three.js throws, and this file can't load if it is.
vi.mock('three', () => {
	throw new Error('Three.js was imported');
});

/** Ids as the room gives them, and a few that differ only by a character. */
const IDS = [
	'5b0f3c2e-8d1a-4c6b-9e7f-1a2b3c4d5e6f',
	'5b0f3c2e-8d1a-4c6b-9e7f-1a2b3c4d5e6e',
	'0e9d8c7b-6a5f-4e3d-2c1b-0a9f8e7d6c5b',
	'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
	'ffffffff-ffff-4fff-bfff-ffffffffffff',
	'00000000-0000-4000-8000-000000000000',
	'test-1',
	'test-2',
];

const HEX = /^#[0-9A-F]{6}$/i;

describe('the names', () => {
	it('give each body and each accent a color of its own', () => {
		for (const body of CHARACTER_BODIES) expect(BODY_COLORS[body]).toMatch(HEX);
		for (const accent of CHARACTER_ACCENTS) expect(ACCENT_COLORS[accent]).toMatch(HEX);
		expect(new Set(Object.values(BODY_COLORS)).size).toBe(CHARACTER_BODIES.length);
		expect(new Set(Object.values(ACCENT_COLORS)).size).toBe(CHARACTER_ACCENTS.length);
	});

	it('give each accessory one the plaza draws, and none nothing', () => {
		expect(ACCESSORY_OF.none).toBeNull();
		// The board's new head pieces, which the plaza doesn't draw yet: the head shows bare.
		const coming = [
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
		];
		for (const name of coming) expect(ACCESSORY_OF[name as CharacterAccessory]).toBeNull();
		const drawn = CHARACTER_ACCESSORIES.filter(
			(name) => name !== 'none' && !coming.includes(name),
		).map((name) => ACCESSORY_OF[name]);
		// Glasses and the scarf are the face's and the neck's now: the plaza draws them from there.
		expect([...drawn, 'glasses', 'scarf'].sort()).toEqual([...ACCESSORIES].sort());
	});

	it('draw glasses and the scarf from their slots, while the head wears nothing', () => {
		const ana = { body: 'pink', accent: 'white' } as const;
		expect(designFor('ana', { ...ana, accessory: 'none', face: 'glasses' }).accessory).toBe(
			'glasses',
		);
		expect(designFor('ana', { ...ana, accessory: 'none', neck: 'scarf' }).accessory).toBe('scarf');
		expect(designFor('ana', { ...ana, accessory: 'cap', face: 'glasses' }).accessory).toBe('cap');
	});

	it('dress a character in exactly those', () => {
		for (const body of CHARACTER_BODIES) {
			for (const accessory of CHARACTER_ACCESSORIES) {
				for (const accent of CHARACTER_ACCENTS) {
					const design = designFor('ana', { body, accessory, accent });
					expect(design.color).toBe(BODY_COLORS[body]);
					expect(design.accessory).toBe(ACCESSORY_OF[accessory]);
					expect(design.accent).toBe(ACCENT_COLORS[accent]);
				}
			}
		}
	});

	it('loads without Three.js', async () => {
		await expect(import('./character')).resolves.toHaveProperty('designFor');
		await expect(import('three')).rejects.toThrow();
	});
});

describe('characterFor', () => {
	it('gives each id a character on the lists, the same on every call', () => {
		for (const id of IDS) {
			const character = characterFor(id);
			expect(characterFor(id)).toEqual(character);
			expect(characterKey(character)).not.toBeNull();
			expect(character.accessory).not.toBe('none');
		}
	});

	it('wears only an accessory every player may wear, never one bought or a rank’s', () => {
		const worn = new Set(
			Array.from({ length: 200 }, (_, i) => characterFor(`member-${i}`).accessory),
		);
		const free = CHARACTER_FREE_ACCESSORIES.filter((accessory) => accessory !== 'none');
		expect([...worn].sort()).toEqual([...free].sort());
	});

	it('is the character the plaza draws an id in until they choose', () => {
		for (const id of IDS) expect(designFor(id, characterFor(id))).toEqual(designFor(id));
	});
});

describe('designFor', () => {
	it('gives the same id the same look on every call', () => {
		for (const id of IDS) expect(designFor(id)).toEqual(designFor(id));
	});

	it('gives different ids different looks', () => {
		const looks = new Set(IDS.map((id) => JSON.stringify(designFor(id))));
		expect(looks.size).toBe(IDS.length);
	});

	it('spreads the looks over the colors and the accessories', () => {
		const many = Array.from({ length: 200 }, (_, i) => designFor(`member-${i}`));
		expect(new Set(many.map((d) => d.color)).size).toBe(CHARACTER_BODIES.length);
		expect(new Set(many.map((d) => d.accessory)).size).toBe(CHARACTER_FREE_ACCESSORIES.length - 1);
	});

	it('always wears one accessory, and never looks just like the default player', () => {
		for (const id of IDS) {
			const design = designFor(id);
			expect(design.accessory).not.toBeNull();
			expect(design).not.toEqual(PLAYER);
		}
	});

	it('keeps the mood and the gaze of the id whatever character is chosen', () => {
		const chosen: Character = { body: 'blue', accessory: 'none', accent: 'white' };
		for (const id of IDS) {
			const { mood, look } = designFor(id);
			expect(designFor(id, chosen)).toMatchObject({ mood, look, accessory: null });
		}
	});
});

describe('portraitDesign', () => {
	it('dresses the character as anyone who wears it, happy and looking ahead', () => {
		const chosen: Character = { body: 'teal', accessory: 'crown', accent: 'dark' };
		for (const id of IDS) {
			const { color, accessory, accent } = designFor(id, chosen);
			expect(portraitDesign(chosen)).toEqual({ color, accessory, accent, mood: 'happy', look: 0 });
		}
	});
});

describe('sameCharacter', () => {
	it('tells two characters apart by their names, none included', () => {
		const ana: Character = { body: 'pink', accessory: 'bow', accent: 'white' };
		expect(sameCharacter(ana, { ...ana })).toBe(true);
		expect(sameCharacter(null, null)).toBe(true);
		expect(sameCharacter(ana, null)).toBe(false);
		expect(sameCharacter(null, ana)).toBe(false);
		expect(sameCharacter(ana, { ...ana, accent: 'dark' })).toBe(false);
		expect(sameCharacter(ana, { ...ana, accessory: 'none' })).toBe(false);
		expect(sameCharacter(ana, { ...ana, body: 'mint' })).toBe(false);
	});
});
