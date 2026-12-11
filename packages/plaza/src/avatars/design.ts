// What an avatar looks like: its color, what its head, face and neck wear, the pattern on its body
// and its mood, as data. The local player's default design, and the walkers' designs: a cast, then
// what a seeded chance picks.
import {
	CHARACTER_FACES,
	CHARACTER_NECKS,
	CHARACTER_PATTERNS,
	readCharacterKey,
	type CharacterFace,
	type CharacterKey,
	type CharacterNeck,
	type CharacterPattern,
} from '@partydita/protocol';
import { INK, P } from '../kit/palette';
import { pick, type Random } from '../random';
import { wearing } from './character';
import { MOODS_PICKED, type Mood } from './moods';

export { MOODS, MOODS_PICKED, type Mood } from './moods';

export const ACCESSORIES = [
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
] as const;
export type Accessory = (typeof ACCESSORIES)[number];

/** What the face wears, the neck wears and the body shows, under the contract's own names. */
export type Face = Exclude<CharacterFace, 'none'>;
export type Neck = Exclude<CharacterNeck, 'none'>;
export type Pattern = Exclude<CharacterPattern, 'none'>;

const worn = <T extends string>(names: readonly T[]): readonly Exclude<T, 'none'>[] =>
	names.filter((name): name is Exclude<T, 'none'> => name !== 'none');

/** Every piece the plaza draws on the face, on the neck and as the body's pattern. */
export const FACES = worn(CHARACTER_FACES);
export const NECKS = worn(CHARACTER_NECKS);
export const PATTERNS = worn(CHARACTER_PATTERNS);

export interface Design {
	/** The body's color. */
	readonly color: string;
	/** What the head wears, or none. */
	readonly accessory: Accessory | null;
	/** What the face wears, if anything. */
	readonly face?: Face;
	/** What the neck wears, if anything. */
	readonly neck?: Neck;
	/** The pattern the body shows, if any. */
	readonly pattern?: Pattern;
	/** The color of what it wears, from which each piece's other colors derive. */
	readonly accent: string;
	readonly mood: Mood;
	/** Where the eyes look: -1 to its right, 0 ahead, 1 to its left. */
	readonly look: -1 | 0 | 1;
	/** How far each arm is raised from the side while it stands, in radians: left, then right. */
	readonly arms?: readonly [number, number];
}

/**
 * Whether two designs wear the same look: the same color, the same pieces and the same accent,
 * whatever their mood, their gaze or their arms.
 */
export const sameWear = (a: Design, b: Design): boolean =>
	a.color === b.color &&
	a.accessory === b.accessory &&
	a.face === b.face &&
	a.neck === b.neck &&
	a.pattern === b.pattern &&
	a.accent === b.accent;

/**
 * How far an arm rests from the body, standing and seated, raised straight out, raised to point,
 * above level so that it shows over a neighbour's shoulder, and raised up, in radians. Seated at a
 * table, among others, it rests closer to the body, so that neighbours' arms clear each other.
 */
export const ARM = { down: 0.45, seated: 0.15, out: 1.35, point: 2.1, up: 2.55 } as const;

/** The mouth each mood shows. */
export const MOUTHS = ['smile', 'o', 'grin', 'flat'] as const;
export type Mouth = (typeof MOUTHS)[number];

const MOUTH: Readonly<Record<Mood, Mouth>> = {
	happy: 'smile',
	wow: 'o',
	sing: 'o',
	grin: 'grin',
	sus: 'flat',
	neutral: 'flat',
};

export const mouthOf = (mood: Mood): Mouth => MOUTH[mood];

/** The local player's design until they choose their own: pink, with a white bow. */
export const PLAYER: Design = {
	color: P.pink,
	accessory: 'bow',
	accent: '#FFFFFF',
	mood: 'happy',
	look: 0,
};

/**
 * The looks of the characters in Partydita's videos, as a character's keys, each with the mood and
 * the gaze it walks with: the first walkers wear them, so that players meet them in the plaza.
 */
const VIDEO_LOOKS: readonly (readonly [CharacterKey, Mood, Design['look']])[] = [
	['pink.party.gold.face=hearts.pattern=dots', 'happy', 0],
	['sky.vueltiao.dark.face=mustache.neck=poncho', 'grin', 0],
	['mint.flower.pink.neck=scarf', 'happy', 1],
	['orange.cap.sky.face=glasses', 'wow', 0],
	['lilac.crown.gold.face=glasses.neck=medal', 'grin', -1],
	['lilac.chullo.white.neck=scarf.pattern=belly', 'happy', 0],
];

/** The design of a walker in the look `key` names: none for a key the plaza can't read. */
const inLook = ([key, mood, look]: (typeof VIDEO_LOOKS)[number]): Design[] => {
	const character = readCharacterKey(key);
	return character === null ? [] : [{ ...wearing(character), mood, look }];
};

/**
 * The walkers' designs, in order: the videos' looks first, then the rest of the cast. Between them,
 * the first 18, which the performance check's plaza strolls, wear every accessory but the bow, the
 * player's own until they choose, every face, neck and pattern, and every mouth, so that it's
 * measured with them all.
 */
const CAST: readonly Design[] = [
	...VIDEO_LOOKS.flatMap(inLook),
	{ color: '#3A86FF', accessory: 'tophat', face: 'mustache', accent: P.dark, mood: 'sus', look: 1 },
	{
		color: '#9BE15D',
		accessory: 'straw',
		pattern: 'belly',
		accent: '#F6D58E',
		mood: 'grin',
		look: 0,
		arms: [ARM.up, ARM.down],
	},
	{
		color: P.orange,
		accessory: 'headphones',
		face: 'hearts',
		accent: P.lilac,
		mood: 'happy',
		look: 0,
	},
	{ color: P.yellow, accessory: 'beanie', pattern: 'dots', accent: P.pink, mood: 'happy', look: 0 },
	{ color: P.mint, accessory: 'flowers', pattern: 'dots', accent: P.pink, mood: 'grin', look: 1 },
	{ color: P.pink, accessory: 'laurel', neck: 'medal', accent: P.yellow, mood: 'happy', look: 0 },
	{
		color: '#2EC4B6',
		accessory: 'pinata',
		pattern: 'stripes',
		accent: P.pink,
		mood: 'wow',
		look: 0,
	},
	{ color: '#FF6B6B', accessory: 'wizard', face: 'mask', accent: P.lilac, mood: 'sus', look: -1 },
	{ color: P.mint, accessory: 'santa', pattern: 'belly', accent: P.pink, mood: 'happy', look: 0 },
	{
		color: P.yellow,
		accessory: 'detective',
		face: 'mustache',
		accent: P.dark,
		mood: 'sus',
		look: 1,
	},
	{ color: '#9BE15D', accessory: 'cat', neck: 'bandana', accent: P.dark, mood: 'happy', look: 0 },
	{ color: P.sky, accessory: 'grad', face: 'nose', accent: P.dark, mood: 'grin', look: 0 },
	{
		color: '#FF6B6B',
		accessory: null,
		neck: 'scarf',
		accent: P.yellow,
		mood: 'wow',
		look: 0,
		arms: [ARM.down, ARM.out],
	},
	{
		color: '#5BD1F5',
		accessory: null,
		face: 'glasses',
		pattern: 'stripes',
		accent: INK,
		mood: 'wow',
		look: 0,
	},
	{ color: P.mint, accessory: 'cap', neck: 'bandana', accent: P.dark, mood: 'happy', look: 0 },
	{ color: '#2EC4B6', accessory: 'flower', neck: 'scarf', accent: P.yellow, mood: 'grin', look: 0 },
	{ color: P.lilac, accessory: 'crown', neck: 'medal', accent: P.yellow, mood: 'grin', look: 0 },
	{ color: P.sky, accessory: 'chullo', neck: 'poncho', accent: P.pink, mood: 'happy', look: 0 },
	{
		color: P.orange,
		accessory: 'vueltiao',
		neck: 'bandana',
		accent: P.yellow,
		mood: 'grin',
		look: 0,
	},
	{
		color: P.pink,
		accessory: 'party',
		face: 'nose',
		accent: P.sky,
		mood: 'happy',
		look: 0,
		arms: [ARM.up, ARM.up],
	},
];

const COLORS = [
	P.pink,
	P.orange,
	P.yellow,
	P.mint,
	P.sky,
	P.lilac,
	'#FF6B6B',
	'#3A86FF',
	'#9BE15D',
	'#2EC4B6',
	'#5BD1F5',
	'#F28DFF',
] as const;
const ACCENTS = [P.pink, P.yellow, P.mint, P.sky, P.orange, P.lilac] as const;
const WALKER_ACCESSORIES: readonly (Accessory | null)[] = [null, ...ACCESSORIES];

/** A design that `random` picks, with one of `accessories` and nothing on its face or neck. */
function pickedDesign(random: Random, accessories: readonly (Accessory | null)[]): Design {
	const looksAside = random() < 0.3;
	return {
		color: pick(random, COLORS),
		accessory: pick(random, accessories),
		accent: pick(random, ACCENTS),
		mood: pick(random, MOODS_PICKED),
		look: looksAside ? (random() < 0.5 ? -1 : 1) : 0,
	};
}

/** The designs of `count` walkers: the cast first, then whatever `random` picks. */
export function walkerDesigns(count: number, random: Random): Design[] {
	return Array.from(
		{ length: count },
		(_, i): Design => CAST[i] ?? pickedDesign(random, WALKER_ACCESSORIES),
	);
}
