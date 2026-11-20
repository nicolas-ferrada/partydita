// The 3D character a player chooses: its lists of names, the key that joins them, a builder that
// never makes a key off the lists, and a reader for the keys the server sends. A key is three names,
// `<body>.<accessory>.<accent>`, then each slot the character wears, `.face=…`, `.neck=…` and
// `.pattern=…`, in that order.

/** The body's colors, by name. The colors themselves are the app's. */
export const CHARACTER_BODIES = [
	'pink',
	'orange',
	'yellow',
	'mint',
	'sky',
	'lilac',
	'coral',
	'blue',
	'lime',
	'teal',
] as const;

export type CharacterBody = (typeof CHARACTER_BODIES)[number];

/** What the head wears, or none. The models are the app's. */
export const CHARACTER_ACCESSORIES = [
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
] as const;

export type CharacterAccessory = (typeof CHARACTER_ACCESSORIES)[number];

/**
 * The accessories every player may wear from the start, as the contract lists them: the rest are
 * bought with coins or a rank's (`cosmetics.ts`). The look an id gives a player who chose no
 * character takes one of these, so that nobody seems to wear one they didn't get.
 */
export const CHARACTER_FREE_ACCESSORIES = [
	'none',
	'beanie',
	'cap',
	'bow',
] as const satisfies readonly CharacterAccessory[];

/** The color of everything the character wears that takes one. */
export const CHARACTER_ACCENTS = [
	'pink',
	'yellow',
	'mint',
	'sky',
	'orange',
	'lilac',
	'white',
	'dark',
	'gold',
] as const;

export type CharacterAccent = (typeof CHARACTER_ACCENTS)[number];

/** What the face wears, or none. */
export const CHARACTER_FACES = ['none', 'glasses', 'nose', 'hearts', 'mustache', 'mask'] as const;

export type CharacterFace = (typeof CHARACTER_FACES)[number];

/** What the neck wears, or none. */
export const CHARACTER_NECKS = ['none', 'scarf', 'bandana', 'poncho', 'medal'] as const;

export type CharacterNeck = (typeof CHARACTER_NECKS)[number];

/** The pattern drawn on the body, or none. */
export const CHARACTER_PATTERNS = ['none', 'belly', 'stripes', 'dots'] as const;

export type CharacterPattern = (typeof CHARACTER_PATTERNS)[number];

/**
 * A character, by its names. With no accessory, its accent is kept, and shows on whatever else it
 * wears. A slot it doesn't wear may be left out, as `none`.
 */
export interface Character {
	readonly body: CharacterBody;
	readonly accessory: CharacterAccessory;
	readonly accent: CharacterAccent;
	readonly face?: CharacterFace;
	readonly neck?: CharacterNeck;
	readonly pattern?: CharacterPattern;
}

/** The slots after the three names, in the key's order, each with its names. */
const SLOTS = {
	face: CHARACTER_FACES,
	neck: CHARACTER_NECKS,
	pattern: CHARACTER_PATTERNS,
} as const;

type Slot = keyof typeof SLOTS;

const SLOT_ORDER = ['face', 'neck', 'pattern'] as const satisfies readonly Slot[];

/**
 * A character's key, as the app sends it: only names on the lists, its slots in their order. Its
 * type names only the body, since spelling every name out would be more than the checker can hold.
 */
export type CharacterKey = `${CharacterBody}.${string}`;

const among =
	<const T extends string>(names: readonly T[]) =>
	(value: unknown): value is T =>
		names.some((name) => name === value);

const isBody = among(CHARACTER_BODIES);
const isAccessory = among(CHARACTER_ACCESSORIES);
const isAccent = among(CHARACTER_ACCENTS);
const isSlot = among(SLOT_ORDER);

/**
 * The key of `character`, for the profile change. Null when one of its names is off its list,
 * which the server would refuse: such a key never leaves the builder.
 */
export function characterKey(character: Character): CharacterKey | null {
	const { body, accessory, accent } = character;
	if (!isBody(body) || !isAccessory(accessory) || !isAccent(accent)) return null;
	let key = `${body}.${accessory}.${accent}`;
	for (const slot of SLOT_ORDER) {
		const name = character[slot] ?? 'none';
		if (!among<string>(SLOTS[slot])(name)) return null;
		if (name !== 'none') key = `${key}.${slot}=${name}`;
	}
	return key as CharacterKey;
}

/**
 * The character a key names, as `PublicUser.character` and the room's players carry it. Null for
 * none, and for a body off the list or a key off the shape. A newer server's names are read
 * part by part, as the contract asks: an accessory or an accent this app doesn't know shows none of
 * it, and a slot or a slot's name it doesn't know is dropped alone. The slots it wears are set, and
 * the rest left out.
 */
export function readCharacterKey(key: string | null): Character | null {
	if (key === null) return null;
	const [body, accessory, accent, ...extras] = key.split('.');
	if (!isBody(body) || accessory === undefined || accent === undefined) return null;
	const slots: { -readonly [S in Slot]?: Character[S] } = {};
	for (const extra of extras) {
		const [slot, name, ...rest] = extra.split('=');
		if (rest.length > 0 || name === undefined || !isSlot(slot)) continue;
		if (among<string>(SLOTS[slot])(name) && name !== 'none') {
			Object.assign(slots, { [slot]: name });
		}
	}
	return {
		body,
		accessory: isAccessory(accessory) ? accessory : 'none',
		accent: isAccent(accent) ? accent : 'white',
		...slots,
	};
}
