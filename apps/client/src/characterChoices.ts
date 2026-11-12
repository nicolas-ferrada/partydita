// The 3D character a player picks on the account screen: the names each choice is read by, the
// character the picker starts from, what it is in words, and the profile change that saves one,
// which never carries a key off the lists.
import type { MessageKey } from '@partydita/core';
import { characterFor } from '@partydita/plaza/characters';
import {
	characterKey,
	readCharacterKey,
	type Character,
	type CharacterAccent,
	type CharacterAccessory,
	type CharacterBody,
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
} as const satisfies Record<CharacterBody | CharacterAccent, MessageKey>;

/** Each accessory, by its name. */
export const ACCESSORY_NAMES = {
	none: 'character.accessory.none',
	beanie: 'character.accessory.beanie',
	cap: 'character.accessory.cap',
	tophat: 'character.accessory.tophat',
	straw: 'character.accessory.straw',
	headphones: 'character.accessory.headphones',
	scarf: 'character.accessory.scarf',
	bow: 'character.accessory.bow',
	flower: 'character.accessory.flower',
	glasses: 'character.accessory.glasses',
	crown: 'character.accessory.crown',
} as const satisfies Record<CharacterAccessory, MessageKey>;

/**
 * The character the picker starts from: the one the player chose, or until they choose, the one
 * their id gives them, which every screen draws them in meanwhile.
 */
export function startingCharacter(user: Pick<PublicUser, 'id' | 'character'>): Character {
	return readCharacterKey(user.character) ?? characterFor(user.id);
}

/**
 * What `character` is, in words: its body's color, then its accessory and the accessory's color
 * where it wears one, "Orange · Beanie · Pink"; without `accent`, as the account's row says it,
 * its accessory alone, "Orange · Beanie".
 */
export function characterLine(i18n: Pick<I18n, 't'>, character: Character, accent = true): string {
	const body = i18n.t(COLOR_NAMES[character.body]);
	if (character.accessory === 'none') return body;
	const worn = [body, i18n.t(ACCESSORY_NAMES[character.accessory])];
	return (accent ? [...worn, i18n.t(COLOR_NAMES[character.accent])] : worn).join(' · ');
}

/**
 * The profile change that saves `picked`, or null when the profile has it already, `saved` being
 * the key the profile has. A character with a name off the lists has no key, and saves nothing.
 */
export function characterChange(picked: Character, saved: string | null): ProfileChange | null {
	const key = characterKey(picked);
	return key === null || key === saved ? null : { character: key };
}
