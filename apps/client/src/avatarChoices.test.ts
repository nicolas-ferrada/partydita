import { AVATAR_PRESETS, type AvatarPhoto, type Me } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { avatarOptions, DEFAULT_ID } from './avatarChoices';

const ID = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';

/** An account with `photos`, its avatar the first one's, or none. */
function me(photos: AvatarPhoto[] = [], choice = 'initial'): Me {
	return {
		user: {
			id: ID,
			name: 'Luna',
			kind: 'user',
			avatar: photos[0]?.key ?? null,
			character: null,
			level: 4,
		},
		avatar: { choice, photos },
		accounts: photos.map(({ provider }) => ({ provider })),
	};
}

const DISCORD: AvatarPhoto = { provider: 'discord', key: 'u:discord1' };
const GOOGLE: AvatarPhoto = { provider: 'google', key: 'u:google1' };
const STEAM: AvatarPhoto = { provider: 'steam', key: 'u:steam1' };

describe('avatarOptions', () => {
	it('offers the default, the initial and the twelve presets in order to an account with no photo', () => {
		const options = avatarOptions(me());
		expect(options.map((option) => option.choice)).toEqual([null, 'initial', ...AVATAR_PRESETS]);
		expect(options.map((option) => option.id)).toEqual([DEFAULT_ID, 'initial', ...AVATAR_PRESETS]);
		expect(options.map((option) => option.key)).toEqual([
			null,
			null,
			...AVATAR_PRESETS.map((preset) => `p:${preset}`),
		]);
	});

	it('offers a photo for each linked account that has one, named as the server names the choice', () => {
		const options = avatarOptions(me([DISCORD, GOOGLE]));
		expect(options.slice(14)).toEqual([
			{
				kind: 'photo',
				choice: 'photo:discord',
				id: 'photo:discord',
				key: 'u:discord1',
				provider: 'discord',
			},
			{
				kind: 'photo',
				choice: 'photo:google',
				id: 'photo:google',
				key: 'u:google1',
				provider: 'google',
			},
		]);
		expect(options).toHaveLength(16);
	});

	it('offers no photo for a linked account without one', () => {
		const account = { ...me(), accounts: [{ provider: 'discord' as const }] };
		expect(avatarOptions(account).some((option) => option.kind === 'photo')).toBe(false);
	});

	it('draws the default as the Discord photo, else the Steam photo, else the initial, never the Google photo', () => {
		const defaultKey = (photos: AvatarPhoto[]) => avatarOptions(me(photos))[0]?.key;
		expect(defaultKey([GOOGLE, STEAM, DISCORD])).toBe('u:discord1');
		expect(defaultKey([GOOGLE, STEAM])).toBe('u:steam1');
		expect(defaultKey([GOOGLE])).toBeNull();
		expect(defaultKey([])).toBeNull();
	});

	it('offers one photo per provider however the server lists them', () => {
		const twice = avatarOptions(me([DISCORD, { provider: 'discord', key: 'u:discord2' }]));
		expect(twice.filter((option) => option.kind === 'photo')).toEqual([
			expect.objectContaining({ id: 'photo:discord', key: 'u:discord1' }),
		]);
	});

	it('offers the character’s portrait after the initial once the account has a character', () => {
		const account = me([DISCORD]);
		const options = avatarOptions({
			...account,
			user: { ...account.user, character: 'pink.bow.white' },
		});
		expect(options[2]).toEqual({
			kind: 'character',
			choice: 'character',
			id: 'character',
			key: 'c:pink.bow.white',
		});
		expect(options.slice(3).map((option) => option.kind)).toEqual([
			...AVATAR_PRESETS.map(() => 'preset'),
			'photo',
		]);
	});

	it('offers no portrait without a character, or for one it can’t read', () => {
		for (const character of [null, 'pink.jetpack.white']) {
			const account = me();
			const options = avatarOptions({ ...account, user: { ...account.user, character } });
			expect(options.some((option) => option.kind === 'character')).toBe(false);
		}
	});

	it('gives every option its own id', () => {
		const account = me([DISCORD, GOOGLE, STEAM]);
		const ids = avatarOptions({
			...account,
			user: { ...account.user, character: 'pink.bow.white' },
		}).map((option) => option.id);
		expect(new Set(ids).size).toBe(ids.length);
	});
});
