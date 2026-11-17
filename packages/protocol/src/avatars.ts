// Avatars: the choices a player picks from, and the keys every view carries to draw one.
import { characterKey, readCharacterKey, type Character, type CharacterKey } from './characters';
import type { Provider } from './providers';

/** The presets, in the picker's order. The app draws each as an icon on its own color. */
export const AVATAR_PRESETS = [
	'paw',
	'rabbit',
	'bird',
	'bee',
	'pizza',
	'icecream',
	'rocket',
	'gamepad',
	'music',
	'bolt',
	'heart',
	'masks',
] as const;

export type AvatarPreset = (typeof AVATAR_PRESETS)[number];

/**
 * What a player picks, as the profile change sends it:
 * - null: the default, the account's Discord photo, else its Steam photo, else the initial;
 * - `'initial'`: the nickname's initial on a color;
 * - a preset;
 * - `'photo:<provider>'`: a linked account's photo, only for the providers among the account's
 *   photos;
 * - `'character'`: the player's 3D character as their portrait, only once they have one.
 */
export type AvatarChoice = null | 'initial' | AvatarPreset | `photo:${Provider}` | 'character';

/**
 * The shape of a preset's or a photo's avatar key, as `PublicUser.avatar` and every view carry it:
 * `p:<preset>` or `u:<version>`. A 3D character's portrait is `c:` and its character's key instead.
 */
export const AVATAR_KEY = /^(p|u):[a-z0-9]{1,32}$/;

/** What starts the avatar key of a 3D character's portrait, before its character's key. */
const PORTRAIT = 'c:';

/** What an avatar key draws. */
export type AvatarDrawing =
	| { readonly kind: 'initial' }
	| { readonly kind: 'preset'; readonly preset: AvatarPreset }
	/** A photo the server serves (`avatarPhotoPath`). Show the initial while it loads or if it fails. */
	| { readonly kind: 'photo'; readonly version: string }
	/**
	 * A 3D character's portrait, which the app draws itself: the same for every key that names the
	 * character, whoever wears it.
	 */
	| { readonly kind: 'character'; readonly key: CharacterKey; readonly character: Character };

const INITIAL: AvatarDrawing = Object.freeze({ kind: 'initial' });

/**
 * What a key draws. Null draws the nickname's initial, and so does a key off the shape, or a preset
 * or a character's name this app doesn't know, which a newer server may send.
 */
export function readAvatarKey(key: string | null): AvatarDrawing {
	if (key?.startsWith(PORTRAIT)) {
		const character = readCharacterKey(key.slice(PORTRAIT.length));
		// The key as this app reads it, its slots included, so that one portrait serves the same look.
		const known = character === null ? null : characterKey(character);
		if (character === null || known === null) return INITIAL;
		return { kind: 'character', key: known, character };
	}
	if (key === null || !AVATAR_KEY.test(key)) return INITIAL;
	const value = key.slice(2);
	if (key.startsWith('u:')) return { kind: 'photo', version: value };
	const preset = AVATAR_PRESETS.find((name) => name === value);
	return preset === undefined ? INITIAL : { kind: 'preset', preset };
}

/**
 * Where a player's photo is: `GET`, with no session, cacheable, since the version changes with the
 * photo. The version may name a photo that isn't the chosen one, as the picker previews them all.
 */
export function avatarPhotoPath(playerId: string, version: string): string {
	return `/api/avatars/${encodeURIComponent(playerId)}?v=${encodeURIComponent(version)}`;
}

/**
 * The photo's errors, which an image element shows as a failed load:
 * - `no_photo`: no such player, or no photo with that version;
 * - `photo_failed`: the provider didn't answer with an image.
 */
export const AVATAR_PHOTO_ERROR_CODES = ['no_photo', 'photo_failed'] as const;

export type AvatarPhotoErrorCode = (typeof AVATAR_PHOTO_ERROR_CODES)[number];
