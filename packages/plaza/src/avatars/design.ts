// What an avatar looks like: its color, its one accessory and its mood, as data. The local
// player's default design, and the walkers' designs, which a seeded chance picks.
import { INK, P } from '../kit/palette';
import { pick, type Random } from '../random';
import { MOODS_PICKED, type Mood } from './moods';

export { MOODS, MOODS_PICKED, type Mood } from './moods';

export const ACCESSORIES = [
	'beanie',
	'cap',
	'tophat',
	'straw',
	'headphones',
	'scarf',
	'bow',
	'flower',
	'glasses',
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

export interface Design {
	/** The body's color. */
	readonly color: string;
	/** The one accessory, or none. */
	readonly accessory: Accessory | null;
	/** The accessory's main color, from which its other colors derive. */
	readonly accent: string;
	readonly mood: Mood;
	/** Where the eyes look: -1 to its right, 0 ahead, 1 to its left. */
	readonly look: -1 | 0 | 1;
	/** How far each arm is raised from the side while it stands, in radians: left, then right. */
	readonly arms?: readonly [number, number];
}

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

/** A suspicious avatar looks out from under heavy lids, its eyes lowered. */
export const hasLids = (mood: Mood): boolean => mood === 'sus';

/** The local player's design until they choose their own: pink, with a white bow. */
export const PLAYER: Design = {
	color: P.pink,
	accessory: 'bow',
	accent: '#FFFFFF',
	mood: 'happy',
	look: 0,
};

/** The first walkers: between them, every accessory and every mouth. */
const CAST: readonly Design[] = [
	{ color: '#3A86FF', accessory: 'tophat', accent: P.dark, mood: 'sus', look: 1 },
	{
		color: '#FF6B6B',
		accessory: 'scarf',
		accent: P.yellow,
		mood: 'wow',
		look: 0,
		arms: [ARM.down, ARM.out],
	},
	{
		color: '#9BE15D',
		accessory: 'straw',
		accent: '#F6D58E',
		mood: 'grin',
		look: 0,
		arms: [ARM.up, ARM.down],
	},
	{ color: '#5BD1F5', accessory: 'glasses', accent: INK, mood: 'wow', look: 0 },
	{ color: P.mint, accessory: 'cap', accent: P.dark, mood: 'happy', look: 0 },
	{ color: P.orange, accessory: 'headphones', accent: P.lilac, mood: 'happy', look: 0 },
	{ color: P.yellow, accessory: 'beanie', accent: P.pink, mood: 'happy', look: 0 },
	{ color: '#2EC4B6', accessory: 'flower', accent: P.yellow, mood: 'grin', look: 0 },
	{ color: P.lilac, accessory: 'crown', accent: P.yellow, mood: 'grin', look: 0 },
	// The head's later pieces, the most to draw first: the test build's walkers, fewer than the cast,
	// wear those, so that its performance is measured with them.
	{ color: P.sky, accessory: 'chullo', accent: P.pink, mood: 'happy', look: 0 },
	{ color: P.mint, accessory: 'flowers', accent: P.pink, mood: 'grin', look: 1 },
	{ color: P.pink, accessory: 'laurel', accent: P.yellow, mood: 'happy', look: 0 },
	{ color: '#2EC4B6', accessory: 'pinata', accent: P.pink, mood: 'wow', look: 0 },
	{ color: '#FF6B6B', accessory: 'wizard', accent: P.lilac, mood: 'sus', look: -1 },
	{ color: P.mint, accessory: 'santa', accent: P.pink, mood: 'happy', look: 0 },
	{ color: P.orange, accessory: 'vueltiao', accent: P.yellow, mood: 'grin', look: 0 },
	{ color: P.yellow, accessory: 'detective', accent: P.dark, mood: 'sus', look: 1 },
	{
		color: P.pink,
		accessory: 'party',
		accent: P.sky,
		mood: 'happy',
		look: 0,
		arms: [ARM.up, ARM.up],
	},
	{ color: '#9BE15D', accessory: 'cat', accent: P.dark, mood: 'happy', look: 0 },
	{ color: P.sky, accessory: 'grad', accent: P.dark, mood: 'grin', look: 0 },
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

/** A design that `random` picks, with one of `accessories`. */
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
