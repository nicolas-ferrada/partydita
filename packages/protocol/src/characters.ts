// The 3D character a player chooses: its three lists of names, the key that joins them, a builder
// that never makes a key off the lists, and a reader for the keys the server sends.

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

/** The accessory, or none. The models are the app's. */
export const CHARACTER_ACCESSORIES = [
	'none',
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

/** The accessory's colors, by name. */
export const CHARACTER_ACCENTS = [
	'pink',
	'yellow',
	'mint',
	'sky',
	'orange',
	'lilac',
	'white',
	'dark',
] as const;

export type CharacterAccent = (typeof CHARACTER_ACCENTS)[number];

/** A character, by its three names. With no accessory, its accent is kept, and nothing shows it. */
export interface Character {
	readonly body: CharacterBody;
	readonly accessory: CharacterAccessory;
	readonly accent: CharacterAccent;
}

/** A character's key, `<body>.<accessory>.<accent>`, as the app sends it: only names on the lists. */
export type CharacterKey = `${CharacterBody}.${CharacterAccessory}.${CharacterAccent}`;

const among =
	<const T extends string>(names: readonly T[]) =>
	(value: unknown): value is T =>
		names.some((name) => name === value);

const isBody = among(CHARACTER_BODIES);
const isAccessory = among(CHARACTER_ACCESSORIES);
const isAccent = among(CHARACTER_ACCENTS);

/**
 * The key of `character`, for the profile change. Null when one of its names is off its list,
 * which the server would refuse: such a key never leaves the builder.
 */
export function characterKey(character: Character): CharacterKey | null {
	const { body, accessory, accent } = character;
	if (!isBody(body) || !isAccessory(accessory) || !isAccent(accent)) return null;
	return `${body}.${accessory}.${accent}`;
}

/**
 * The character a key names, as `PublicUser.character` and the room's players carry it. Null for
 * none, and for a key off the shape or with a name off the lists, which counts as none, as a newer
 * server's names would.
 */
export function readCharacterKey(key: string | null): Character | null {
	if (key === null) return null;
	const [body, accessory, accent, ...rest] = key.split('.');
	if (rest.length > 0 || !isBody(body) || !isAccessory(accessory) || !isAccent(accent)) {
		return null;
	}
	return { body, accessory, accent };
}
