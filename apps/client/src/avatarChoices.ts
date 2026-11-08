// The avatars a player picks from on the account screen: the default, their initial, the presets
// and each linked account's photo, each with what the profile change sends, how the server names it
// as the current choice, and the key that draws it.
import {
	AVATAR_PRESETS,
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
 * Every avatar this account can pick, in the picker's order: the default, the initial, the presets,
 * and a photo for each linked account that has one, as `GET /api/me` lists them.
 */
export function avatarOptions(me: Me): AvatarOption[] {
	const photos = uniqueByProvider(me.avatar.photos);
	const fallback = DEFAULT_PHOTOS.map((provider) =>
		photos.find((photo) => photo.provider === provider),
	).find((photo) => photo !== undefined);
	return [
		{ kind: 'default', choice: null, id: DEFAULT_ID, key: fallback?.key ?? null },
		{ kind: 'initial', choice: 'initial', id: 'initial', key: null },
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
