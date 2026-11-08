// The avatars a player picks from on the account screen: the default, their initial, their 3D
// character's portrait once they have one, the presets and each linked account's photo, each with
// what the profile change sends, how the server names it as the current choice, and the key that
// draws it.
import {
	AVATAR_PRESETS,
	readCharacterKey,
	type AvatarPhoto,
	type AvatarPreset,
	type Me,
	type Provider,
} from '@partydita/protocol';

/** One avatar the player can pick. */
export type AvatarOption =
	/** The default: the account's Discord photo, else its Steam photo, else the initial. */
	| {
			readonly kind: 'default';
			readonly choice: null;
			readonly id: string;
			readonly key: string | null;
	  }
	| {
			readonly kind: 'initial';
			readonly choice: 'initial';
			readonly id: string;
			readonly key: null;
	  }
	/** The 3D character's portrait, which draws the character the profile has now. */
	| {
			readonly kind: 'character';
			readonly choice: 'character';
			readonly id: string;
			readonly key: string;
	  }
	| {
			readonly kind: 'preset';
			readonly choice: AvatarPreset;
			readonly id: string;
			readonly key: string;
	  }
	| {
			readonly kind: 'photo';
			readonly choice: `photo:${Provider}`;
			readonly id: string;
			readonly key: string;
			readonly provider: Provider;
	  };

/**
 * The default's id. The server names the current choice by what it draws, so it never names the
 * default: a default that draws the initial is `'initial'`, and one that draws the Discord photo
 * `'photo:discord'`. Only a pick made on the screen marks it.
 */
export const DEFAULT_ID = 'default';

/** The photos the default draws, the first one the account has: never Google's. */
const DEFAULT_PHOTOS: readonly Provider[] = ['discord', 'steam'];

/**
 * Every avatar this account can pick, in the picker's order: the default, the initial, the 3D
 * character's portrait once the account has a character, the presets, and a photo for each linked
 * account that has one, as `GET /api/me` lists them. A character this app can't read offers none.
 */
export function avatarOptions(me: Me): AvatarOption[] {
	const photos = uniqueByProvider(me.avatar.photos);
	const fallback = DEFAULT_PHOTOS.map((provider) =>
		photos.find((photo) => photo.provider === provider),
	).find((photo) => photo !== undefined);
	const { character } = me.user;
	const portrait: AvatarOption[] =
		character === null || readCharacterKey(character) === null
			? []
			: [{ kind: 'character', choice: 'character', id: 'character', key: `c:${character}` }];
	return [
		{ kind: 'default', choice: null, id: DEFAULT_ID, key: fallback?.key ?? null },
		{ kind: 'initial', choice: 'initial', id: 'initial', key: null },
		...portrait,
		...AVATAR_PRESETS.map((preset): AvatarOption => ({
			kind: 'preset',
			choice: preset,
			id: preset,
			key: `p:${preset}`,
		})),
		...photos.map(({ provider, key }): AvatarOption => ({
			kind: 'photo',
			choice: `photo:${provider}`,
			id: `photo:${provider}`,
			key,
			provider,
		})),
	];
}

/** The photos, one per provider: the first one the server lists for each. */
function uniqueByProvider(photos: readonly AvatarPhoto[]): AvatarPhoto[] {
	return photos.filter(
		(photo, index) => photos.findIndex((other) => other.provider === photo.provider) === index,
	);
}
