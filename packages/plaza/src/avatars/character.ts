// The 3D characters players choose, as the plaza draws them: each name's color or piece, the
// design a player wears, and the character their id gives them until they choose one. It brings no
// Three.js, so a screen without the plaza can draw the same choices with the same colors.
import {
	CHARACTER_BODIES,
	CHARACTER_FREE_ACCESSORIES,
	characterKey,
	type Character,
	type CharacterAccent,
	type CharacterAccessory,
	type CharacterBody,
} from '@partydita/protocol';
import { P } from '../kit/palette';
import { createRandom, pick, seedFrom, type Random } from '../random';
// Only types from the rest of an avatar's design, which the entry, loading this module, never needs.
import type { Accessory, Design } from './design';
import { MOODS_PICKED } from './moods';

/** The ink every avatar is outlined in, for a drawing of one without the plaza. */
export { INK } from '../kit/palette';

/** Each body's color. */
export const BODY_COLORS: Readonly<Record<CharacterBody, string>> = {
	pink: P.pink,
	orange: P.orange,
	yellow: P.yellow,
	mint: P.mint,
	sky: P.sky,
	lilac: P.lilac,
	coral: '#FF6B6B',
	blue: '#3A86FF',
	lime: '#9BE15D',
	teal: '#2EC4B6',
};

/** Each accent's color, from which the other colors of every piece that takes it derive. */
export const ACCENT_COLORS: Readonly<Record<CharacterAccent, string>> = {
	pink: P.pink,
	yellow: P.yellow,
	mint: P.mint,
	sky: P.sky,
	orange: P.orange,
	lilac: P.lilac,
	white: '#FFFFFF',
	dark: P.dark,
	gold: '#E8B84A',
};

/**
 * What a character's portrait is drawn on, from its top to its bottom: the plaza's sky at dusk, its
 * lilac falling to its warm glow.
 */
export const PORTRAIT_DUSK = ['#7A4290', '#FFB27A'] as const;

/** The accessory each name draws on the head, or none. */
export const ACCESSORY_OF: Readonly<Record<CharacterAccessory, Accessory | null>> = {
	none: null,
	beanie: 'beanie',
	cap: 'cap',
	tophat: 'tophat',
	straw: 'straw',
	headphones: 'headphones',
	bow: 'bow',
	flower: 'flower',
	crown: 'crown',
	party: 'party',
	cat: 'cat',
	chullo: 'chullo',
	flowers: 'flowers',
	vueltiao: 'vueltiao',
	pinata: 'pinata',
	detective: 'detective',
	wizard: 'wizard',
	grad: 'grad',
	laurel: 'laurel',
	santa: 'santa',
};

/**
 * An id always gives one accessory, of those every player may wear: never one bought with coins
 * or a rank's, which a player who chose none would seem to have got.
 */
const WORN = CHARACTER_FREE_ACCESSORIES.filter((accessory) => accessory !== 'none');
/** An id gives one of the bright accents, never white or dark. */
const BRIGHT_ACCENTS: readonly CharacterAccent[] = [
	'pink',
	'yellow',
	'mint',
	'sky',
	'orange',
	'lilac',
];

/** What a player's id gives them: a character, and the mood and the gaze they always have. */
interface Seeded {
	readonly character: Character;
	readonly mood: Design['mood'];
	readonly look: Design['look'];
}

/** Picked by a chance seeded with the id, so the same id gives the same on every device. */
function seeded(id: string): Seeded {
	const random: Random = createRandom(seedFrom(id));
	// In the order the plaza has always picked them, so an id keeps its accessory, mood and gaze.
	const looksAside = random() < 0.3;
	const character: Character = {
		body: pick(random, CHARACTER_BODIES),
		accessory: pick(random, WORN),
		accent: pick(random, BRIGHT_ACCENTS),
	};
	const mood = pick(random, MOODS_PICKED);
	const look = looksAside ? (random() < 0.5 ? -1 : 1) : 0;
	return { character, mood, look };
}

/** The character player `id` wears until they choose one: always with an accessory. */
export const characterFor = (id: string): Character => seeded(id).character;

/**
 * The design of player `id`, wearing `character`, or the one their id gives until they choose. Their
 * mood and their gaze come from their id either way, so a new character changes only how they look.
 */
export function designFor(id: string, character: Character | null = null): Design {
	const { character: own, mood, look } = seeded(id);
	return { ...wearing(character ?? own), mood, look };
}

/**
 * The design of `character`'s portrait: the same whoever wears it, so one portrait serves them all,
 * happy and looking ahead.
 */
export const portraitDesign = (character: Character): Design => ({
	...wearing(character),
	mood: 'happy',
	look: 0,
});

/**
 * What `character` wears, in the plaza's colors and models: the face's, the neck's and the
 * pattern's under their own names, which the plaza draws as they are.
 */
function wearing(
	character: Character,
): Pick<Design, 'color' | 'accessory' | 'face' | 'neck' | 'pattern' | 'accent'> {
	const { face = 'none', neck = 'none', pattern = 'none' } = character;
	return {
		color: BODY_COLORS[character.body],
		accessory: ACCESSORY_OF[character.accessory],
		...(face === 'none' ? {} : { face }),
		...(neck === 'none' ? {} : { neck }),
		...(pattern === 'none' ? {} : { pattern }),
		accent: ACCENT_COLORS[character.accent],
	};
}

/** Whether two characters are the same, none included: a slot left out is its none. */
export const sameCharacter = (a: Character | null, b: Character | null): boolean =>
	a === b || (a !== null && b !== null && characterKey(a) === characterKey(b));
