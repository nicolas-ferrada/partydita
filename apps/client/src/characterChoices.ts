// The 3D character a player picks in "Your character": the names each choice is read by, the pieces
// it wears in the picker's order, the character the picker starts from, what it is in words, and
// the profile change that saves one, which never carries a key off the lists.
import type { MessageKey } from '@partydita/core';
import { characterFor } from '@partydita/plaza/characters';
import {
	CHARACTER_ACCESSORIES,
	CHARACTER_FACES,
	CHARACTER_NECKS,
	CHARACTER_PATTERNS,
	characterKey,
	readCharacterKey,
	type Character,
	type CharacterAccent,
	type CharacterAccessory,
	type CharacterBody,
	type CharacterFace,
	type CharacterNeck,
	type CharacterPattern,
	type ProfileChange,
	type PublicUser,
} from '@partydita/protocol';
import type { I18n } from '@partydita/ui';

/** Each body's and accent's color, by its name. */
export const COLOR_NAMES = {
	pink: 'character.color.pink',
	orange: 'character.color.orange',
	yellow: 'character.color.yellow',
	mint: 'character.color.mint',
	sky: 'character.color.sky',
	lilac: 'character.color.lilac',
	coral: 'character.color.coral',
	blue: 'character.color.blue',
	lime: 'character.color.lime',
	teal: 'character.color.teal',
	white: 'character.color.white',
	dark: 'character.color.dark',
	gold: 'character.color.gold',
} as const satisfies Record<CharacterBody | CharacterAccent, MessageKey>;

/** Each accessory, by its name. */
export const ACCESSORY_NAMES = {
	none: 'character.accessory.none',
	beanie: 'character.accessory.beanie',
	cap: 'character.accessory.cap',
	tophat: 'character.accessory.tophat',
	straw: 'character.accessory.straw',
	headphones: 'character.accessory.headphones',
	bow: 'character.accessory.bow',
	flower: 'character.accessory.flower',
	crown: 'character.accessory.crown',
	party: 'character.accessory.party',
	cat: 'character.accessory.cat',
	chullo: 'character.accessory.chullo',
	flowers: 'character.accessory.flowers',
	vueltiao: 'character.accessory.vueltiao',
	pinata: 'character.accessory.pinata',
	detective: 'character.accessory.detective',
	wizard: 'character.accessory.wizard',
	grad: 'character.accessory.grad',
	laurel: 'character.accessory.laurel',
	santa: 'character.accessory.santa',
} as const satisfies Record<CharacterAccessory, MessageKey>;

/** What the face wears, by its name. */
export const FACE_NAMES = {
	none: 'character.face.none',
	glasses: 'character.face.glasses',
	nose: 'character.face.nose',
	hearts: 'character.face.hearts',
	mustache: 'character.face.mustache',
	mask: 'character.face.mask',
} as const satisfies Record<CharacterFace, MessageKey>;

/** What the neck wears, by its name. */
export const NECK_NAMES = {
	none: 'character.neck.none',
	scarf: 'character.neck.scarf',
	bandana: 'character.neck.bandana',
	poncho: 'character.neck.poncho',
	medal: 'character.neck.medal',
} as const satisfies Record<CharacterNeck, MessageKey>;

/** The body's pattern, by its name. */
export const PATTERN_NAMES = {
	none: 'character.pattern.none',
	belly: 'character.pattern.belly',
	stripes: 'character.pattern.stripes',
	dots: 'character.pattern.dots',
} as const satisfies Record<CharacterPattern, MessageKey>;

/** What a character wears besides its colors, in the picker's order: the head's, then each slot. */
export const PIECES = ['accessory', 'face', 'neck', 'pattern'] as const;

export type Piece = (typeof PIECES)[number];

/** Each piece's group, by its title. */
export const PIECE_TITLES = {
	accessory: 'account.characterHead',
	face: 'account.characterFace',
	neck: 'account.characterNeck',
	pattern: 'account.characterPattern',
} as const satisfies Record<Piece, MessageKey>;

/** A piece's choice: its name on the contract's list, its name's text, and the pick it makes. */
export interface PieceChoice {
	readonly name: string;
	readonly key: MessageKey;
	readonly change: Partial<Character>;
}

const choicesOf = <P extends Piece>(
	piece: P,
	names: readonly NonNullable<Character[P]>[],
	keys: Readonly<Record<NonNullable<Character[P]>, MessageKey>>,
): readonly PieceChoice[] =>
	names.map((name) => ({
		name,
		key: keys[name],
		// A computed key loses `piece`'s own type: `names` are its list's.
		change: { [piece]: name } as Partial<Character>,
	}));

/** Each piece's choices, none first, in the contract's order. */
export const PIECE_CHOICES: Readonly<Record<Piece, readonly PieceChoice[]>> = {
	accessory: choicesOf('accessory', CHARACTER_ACCESSORIES, ACCESSORY_NAMES),
	face: choicesOf('face', CHARACTER_FACES, FACE_NAMES),
	neck: choicesOf('neck', CHARACTER_NECKS, NECK_NAMES),
	pattern: choicesOf('pattern', CHARACTER_PATTERNS, PATTERN_NAMES),
};

/** What `character` wears as `piece`, none where it's left out. */
export const pieceOf = (character: Character, piece: Piece): string => character[piece] ?? 'none';

/**
 * The patterns drawn in the accent's color. The belly isn't: it's the body's own, a pattern every
 * character may wear for free.
 */
const ACCENT_PATTERNS: readonly string[] = ['stripes', 'dots'] satisfies CharacterPattern[];

/**
 * Whether anything `character` wears shows its accent: a piece on its head, face or neck, or a
 * pattern in that color. Without one, its accent is kept, and shows nowhere.
 */
export function showsAccent(character: Character): boolean {
	const worn = (piece: Piece) => pieceOf(character, piece) !== 'none';
	return (
		worn('accessory') ||
		worn('face') ||
		worn('neck') ||
		ACCENT_PATTERNS.includes(pieceOf(character, 'pattern'))
	);
}

/**
 * The character the picker starts from: the one the player chose, or until they choose, the one
 * their id gives them, which every screen draws them in meanwhile.
 */
export function startingCharacter(user: Pick<PublicUser, 'id' | 'character'>): Character {
	return readCharacterKey(user.character) ?? characterFor(user.id);
}

/**
 * What `character` is, in words: its body's color, then each piece it wears in the picker's order,
 * and their color where anything worn shows it, "Orange · Beanie · Glasses · Stripes · Pink";
 * without `accent`, as the profile's row says it, its body and what it wears alone, "Orange ·
 * Beanie · Glasses · Stripes".
 */
export function characterLine(i18n: Pick<I18n, 't'>, character: Character, accent = true): string {
	const worn = PIECES.flatMap((piece) => {
		const name = pieceOf(character, piece);
		const choice = PIECE_CHOICES[piece].find((each) => each.name === name);
		return name === 'none' || choice === undefined ? [] : [i18n.t(choice.key)];
	});
	const color = accent && showsAccent(character) ? [i18n.t(COLOR_NAMES[character.accent])] : [];
	return [i18n.t(COLOR_NAMES[character.body]), ...worn, ...color].join(' · ');
}

/**
 * The profile change that saves `picked`, or null when the profile has it already, `saved` being
 * the key the profile has. A character with a name off the lists has no key, and saves nothing.
 */
export function characterChange(picked: Character, saved: string | null): ProfileChange | null {
	const key = characterKey(picked);
	return key === null || key === saved ? null : { character: key };
}
