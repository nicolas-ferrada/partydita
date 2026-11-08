// What an avatar looks like: its color, its one accessory and its mood, as data. The local
// player's default design, and the walkers' and the room's members' designs, which a seeded chance
// picks.
import { INK, P } from '../kit/palette';
import { createRandom, pick, seedFrom, type Random } from '../random';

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
] as const;
export type Accessory = (typeof ACCESSORIES)[number];

export const MOODS = ['happy', 'wow', 'grin', 'sus', 'sing', 'neutral'] as const;
export type Mood = (typeof MOODS)[number];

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

/** How far an arm rests from the body, raised straight out, and raised up, in radians. */
export const ARM = { down: 0.45, out: 1.35, up: 2.55 } as const;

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
/** Happy more often than not. */
const MOODS_PICKED: readonly Mood[] = ['happy', 'happy', 'grin', 'wow', 'sus'];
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

/**
 * The design of the room's member `id`, the same for the same id on every call and every device,
 * until players choose their own: picked by a chance seeded with the id, always with one accessory.
 */
export const designFor = (id: string): Design =>
	pickedDesign(createRandom(seedFrom(id)), ACCESSORIES);
