import { translator } from '@partydita/core';
import { characterFor } from '@partydita/plaza/characters';
import { OWN_COLORED } from '@partydita/plaza/pieces';
import {
	CHARACTER_ACCENTS,
	CHARACTER_ACCESSORIES,
	CHARACTER_BODIES,
	CHARACTER_FACES,
	CHARACTER_NECKS,
	CHARACTER_PATTERNS,
	characterKey,
	type Character,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	ACCESSORY_NAMES,
	characterChange,
	characterLine,
	COLOR_NAMES,
	FACE_NAMES,
	NECK_NAMES,
	PATTERN_NAMES,
	PIECE_CHOICES,
	PIECE_TITLES,
	PIECES,
	showsAccent,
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

	it('name every piece’s group apart, in both languages', () => {
		for (const locale of ['en', 'es'] as const) {
			const t = translator(locale);
			const titles = PIECES.map((piece) => t(PIECE_TITLES[piece]));
			expect(new Set(titles).size).toBe(PIECES.length);
		}
	});
});

describe('the pieces', () => {
	it('come in the picker’s order: the head, then the face, the neck and the pattern', () => {
		expect(PIECES).toEqual(['accessory', 'face', 'neck', 'pattern']);
	});

	it('offer each list’s names in the contract’s order, none first, each by its own name', () => {
		const lists = [
			['accessory', CHARACTER_ACCESSORIES, ACCESSORY_NAMES],
			['face', CHARACTER_FACES, FACE_NAMES],
			['neck', CHARACTER_NECKS, NECK_NAMES],
			['pattern', CHARACTER_PATTERNS, PATTERN_NAMES],
		] as const;
		for (const [piece, names, keys] of lists) {
			const choices = PIECE_CHOICES[piece];
			expect(choices.map(({ name }) => name)).toEqual(names);
			expect(choices[0]?.name).toBe('none');
			for (const choice of choices) {
				expect(choice.key).toBe((keys as Record<string, string>)[choice.name]);
				expect(choice.change).toEqual({ [piece]: choice.name });
			}
		}
	});

	it('make picks that save as one key, every slot in it', () => {
		const base: Character = { body: 'pink', accessory: 'chullo', accent: 'white' };
		const picked = [PIECE_CHOICES.face[2], PIECE_CHOICES.neck[3], PIECE_CHOICES.pattern[2]].reduce(
			(character: Character, choice) => ({ ...character, ...choice?.change }),
			base,
		);
		expect(characterKey(picked)).toBe('pink.chullo.white.face=nose.neck=poncho.pattern=stripes');
	});
});

describe('showsAccent', () => {
	const bare: Character = { body: 'lime', accessory: 'none', accent: 'dark' };

	it('shows it on any piece of the head, the face or the neck', () => {
		expect(showsAccent({ ...bare, accessory: 'beanie' })).toBe(true);
		expect(showsAccent({ ...bare, face: 'glasses' })).toBe(true);
		expect(showsAccent({ ...bare, neck: 'scarf' })).toBe(true);
	});

	it('shows it on a pattern drawn in it, the stripes and the dots, and not on the belly', () => {
		expect(showsAccent({ ...bare, pattern: 'stripes' })).toBe(true);
		expect(showsAccent({ ...bare, pattern: 'dots' })).toBe(true);
		expect(showsAccent({ ...bare, pattern: 'belly' })).toBe(false);
	});

	it('shows it on no piece of its own colors alone, wherever it’s worn', () => {
		for (const accessory of ['vueltiao', 'detective', 'santa'] as const) {
			expect(showsAccent({ ...bare, accessory })).toBe(false);
		}
		expect(showsAccent({ ...bare, face: 'nose' })).toBe(false);
		expect(showsAccent({ ...bare, face: 'mustache' })).toBe(false);
		expect(showsAccent({ ...bare, neck: 'medal' })).toBe(false);
		const costume: Character = {
			...bare,
			accessory: 'santa',
			face: 'nose',
			neck: 'medal',
			pattern: 'belly',
		};
		expect(showsAccent(costume)).toBe(false);
		// Anything else worn with them shows it.
		expect(showsAccent({ ...costume, face: 'mask' })).toBe(true);
		expect(showsAccent({ ...costume, neck: 'poncho' })).toBe(true);
		expect(showsAccent({ ...costume, accessory: 'wizard' })).toBe(true);
	});

	it('follows the plaza’s own list of the pieces that keep their colors, piece by piece', () => {
		for (const piece of PIECES) {
			for (const { name, change } of PIECE_CHOICES[piece]) {
				if (name === 'none') continue;
				const own: readonly string[] = OWN_COLORED[piece];
				expect(showsAccent({ ...bare, ...change })).toBe(!own.includes(name));
			}
		}
	});

	it('shows it nowhere while the character wears nothing, its slots none or left out', () => {
		expect(showsAccent(bare)).toBe(false);
		expect(showsAccent({ ...bare, face: 'none', neck: 'none', pattern: 'none' })).toBe(false);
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

	it('says the body alone where it wears nothing, whose color then shows nowhere', () => {
		const t = translator('en');
		const bare: Character = { body: 'lime', accessory: 'none', accent: 'dark' };
		expect(characterLine({ t }, bare)).toBe(t(COLOR_NAMES.lime));
		expect(characterLine({ t }, bare, false)).toBe(t(COLOR_NAMES.lime));
		const none: Character = { ...bare, face: 'none', neck: 'none', pattern: 'none' };
		expect(characterLine({ t }, none)).toBe(t(COLOR_NAMES.lime));
	});

	it('says every slot worn, in the picker’s order, then their color', () => {
		for (const locale of ['en', 'es'] as const) {
			const t = translator(locale);
			const dressed: Character = {
				body: 'teal',
				accessory: 'chullo',
				accent: 'gold',
				face: 'mustache',
				neck: 'poncho',
				pattern: 'dots',
			};
			const worn = [
				t(COLOR_NAMES.teal),
				t(ACCESSORY_NAMES.chullo),
				t(FACE_NAMES.mustache),
				t(NECK_NAMES.poncho),
				t(PATTERN_NAMES.dots),
			];
			expect(characterLine({ t }, dressed)).toBe([...worn, t(COLOR_NAMES.gold)].join(' · '));
			expect(characterLine({ t }, dressed, false)).toBe(worn.join(' · '));
		}
	});

	it('says a slot without a head piece, and their color only where something shows it', () => {
		const t = translator('en');
		const glasses: Character = { body: 'sky', accessory: 'none', accent: 'pink', face: 'glasses' };
		expect(characterLine({ t }, glasses)).toBe(
			[t(COLOR_NAMES.sky), t(FACE_NAMES.glasses), t(COLOR_NAMES.pink)].join(' · '),
		);
		const belly: Character = { body: 'sky', accessory: 'none', accent: 'pink', pattern: 'belly' };
		expect(characterLine({ t }, belly)).toBe(
			[t(COLOR_NAMES.sky), t(PATTERN_NAMES.belly)].join(' · '),
		);
	});

	it('drops the color where all it wears keeps colors of its own', () => {
		const t = translator('en');
		const santa: Character = { body: 'mint', accessory: 'santa', accent: 'pink', neck: 'medal' };
		expect(characterLine({ t }, santa)).toBe(
			[t(COLOR_NAMES.mint), t(ACCESSORY_NAMES.santa), t(NECK_NAMES.medal)].join(' · '),
		);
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
