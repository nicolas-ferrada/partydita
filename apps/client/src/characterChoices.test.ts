import { translator } from '@partydita/core';
import { characterFor } from '@partydita/plaza/characters';
import {
	CHARACTER_ACCENTS,
	CHARACTER_ACCESSORIES,
	CHARACTER_BODIES,
	type Character,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	ACCESSORY_NAMES,
	characterChange,
	characterLine,
	COLOR_NAMES,
	startingCharacter,
} from './characterChoices';

const ID = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';

describe('the names', () => {
	it('name every color and accessory on the lists, each apart, in both languages', () => {
		for (const locale of ['en', 'es'] as const) {
			const t = translator(locale);
			const colors = [...CHARACTER_BODIES, ...CHARACTER_ACCENTS].map((name) =>
				t(COLOR_NAMES[name]),
			);
			expect(new Set(colors).size).toBe(Object.keys(COLOR_NAMES).length);
			const accessories = CHARACTER_ACCESSORIES.map((name) => t(ACCESSORY_NAMES[name]));
			expect(new Set(accessories).size).toBe(CHARACTER_ACCESSORIES.length);
		}
	});
});

describe('characterLine', () => {
	it('says the body, then the accessory and its color, in the language on screen', () => {
		for (const locale of ['en', 'es'] as const) {
			const t = translator(locale);
			const beanie: Character = { body: 'orange', accessory: 'beanie', accent: 'pink' };
			const [body, accessory, accent] = [
				t(COLOR_NAMES.orange),
				t(ACCESSORY_NAMES.beanie),
				t(COLOR_NAMES.pink),
			];
			expect(characterLine({ t }, beanie)).toBe(`${body} · ${accessory} · ${accent}`);
			expect(characterLine({ t }, beanie, false)).toBe(`${body} · ${accessory}`);
		}
	});

	it('says the body alone where there’s no accessory, whose color then shows nowhere', () => {
		const t = translator('en');
		const bare: Character = { body: 'lime', accessory: 'none', accent: 'dark' };
		expect(characterLine({ t }, bare)).toBe(t(COLOR_NAMES.lime));
		expect(characterLine({ t }, bare, false)).toBe(t(COLOR_NAMES.lime));
	});
});

describe('startingCharacter', () => {
	it('starts from the character the player chose', () => {
		expect(startingCharacter({ id: ID, character: 'lime.none.dark' })).toEqual({
			body: 'lime',
			accessory: 'none',
			accent: 'dark',
		});
	});

	it('starts from the one their id gives them until they choose, or for a key it can’t read', () => {
		expect(startingCharacter({ id: ID, character: null })).toEqual(characterFor(ID));
		expect(startingCharacter({ id: ID, character: 'purple.bow.dark' })).toEqual(characterFor(ID));
	});
});

describe('characterChange', () => {
	const picked: Character = { body: 'coral', accessory: 'headphones', accent: 'white' };

	it('saves the character picked by its key', () => {
		expect(characterChange(picked, null)).toEqual({ character: 'coral.headphones.white' });
		expect(characterChange(picked, 'coral.headphones.dark')).toEqual({
			character: 'coral.headphones.white',
		});
	});

	it('saves the one an id gives once the player picks it, though it already shows', () => {
		const own = characterFor(ID);
		expect(characterChange(own, null)).not.toBeNull();
	});

	it('saves nothing the profile has already', () => {
		expect(characterChange(picked, 'coral.headphones.white')).toBeNull();
	});

	it('never sends a key with a name off the lists', () => {
		const off = { ...picked, accent: 'silver' } as unknown as Character;
		expect(characterChange(off, null)).toBeNull();
	});
});
