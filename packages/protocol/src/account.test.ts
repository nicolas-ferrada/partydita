import { describe, expect, it } from 'vitest';
import {
	changeProfile,
	deleteAccount,
	getMe,
	logOutEverywhere,
	parseMe,
	PROFILE_ERROR_CODES,
	unlinkAccount,
	type ProfileChange,
	type ProfileErrorCode,
} from './account';
import { ProtocolError } from './parse';

const me = {
	user: {
		id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
		name: 'Luna',
		kind: 'user',
		avatar: 'u:1k9xq3zf',
		character: 'pink.bow.white',
		level: 4,
	},
	avatar: {
		choice: 'photo:discord',
		photos: [
			{ provider: 'discord', key: 'u:1k9xq3zf' },
			{ provider: 'google', key: 'u:7h2m' },
		],
	},
	accounts: [{ provider: 'discord' }, { provider: 'google' }],
};

describe('parseMe', () => {
	it('reads the player, their avatar’s choices and their linked accounts', () => {
		expect(parseMe(me)).toEqual(me);
		const guest = { ...me, avatar: { choice: 'initial', photos: [] }, accounts: [] };
		expect(parseMe(guest)).toEqual(guest);
	});

	it('reads the shop of what the character may wear, where the server sells it', () => {
		const cosmetics = {
			coins: 60,
			items: [{ item: 'accessory:crown', rank: 'gold', wearable: false }],
		};
		expect(parseMe({ ...me, cosmetics }).cosmetics).toEqual(cosmetics);
		expect(parseMe(me).cosmetics).toBeUndefined();
		expect(() => parseMe({ ...me, cosmetics: { coins: 60 } })).toThrow(ProtocolError);
	});

	it('ignores fields it doesn’t know, at any depth', () => {
		const extended = {
			...me,
			avatar: { ...me.avatar, photos: [{ provider: 'discord', key: 'u:1k9xq3zf', size: 128 }] },
			accounts: [{ provider: 'discord', linkedAt: 1 }],
			stats: {},
		};
		expect(parseMe(extended)).toEqual({
			...me,
			avatar: { ...me.avatar, photos: [{ provider: 'discord', key: 'u:1k9xq3zf' }] },
			accounts: [{ provider: 'discord' }],
		});
	});

	it('refuses an off-shape answer', () => {
		const offShape = [
			{ ...me, user: undefined },
			{ ...me, avatar: { photos: [] } },
			{ ...me, avatar: { choice: 'initial', photos: {} } },
			{ ...me, avatar: { choice: 'initial', photos: [{ provider: 'myspace', key: 'u:1' }] } },
			{ ...me, accounts: [{}] },
		];
		for (const body of offShape) expect(() => parseMe(body)).toThrow(ProtocolError);
	});
});

describe('the account’s calls', () => {
	it('all send the session', () => {
		const calls = [
			getMe(),
			changeProfile({ nickname: 'Luna' }),
			unlinkAccount('google'),
			logOutEverywhere(),
			deleteAccount(),
		];
		for (const call of calls) expect(call.session).toBe('required');
		expect(getMe()).toMatchObject({ method: 'GET', path: '/api/me' });
		expect(unlinkAccount('google')).toMatchObject({
			path: '/api/account/unlink',
			body: { provider: 'google' },
		});
		expect(logOutEverywhere().path).toBe('/api/account/logout-all');
		expect(deleteAccount().path).toBe('/api/account/delete');
	});

	it('change at least one of the nickname, the avatar and the character', () => {
		const changes: ProfileChange[] = [
			{ nickname: 'Luna' },
			{ avatar: 'bee' },
			{ avatar: null },
			{ avatar: 'photo:google' },
			{ nickname: 'Luna', avatar: 'initial' },
			{ character: 'pink.bow.white' },
			{ character: null },
			{ character: 'teal.none.dark', avatar: 'character' },
		];
		for (const change of changes) {
			expect(changeProfile(change)).toMatchObject({ path: '/api/account/profile', body: change });
		}
		// @ts-expect-error: the server answers nothing_to_change.
		const nothing: ProfileChange = {};
		// @ts-expect-error: not one of the presets.
		const unknown: ProfileChange = { avatar: 'dragon' };
		// @ts-expect-error: a key off the lists never goes out.
		const offList: ProfileChange = { character: 'purple.bow.white' };
		expect([nothing, unknown, offList]).toHaveLength(3);
	});

	it('type the profile’s codes apart', () => {
		const code: ProfileErrorCode = 'bad_character';
		// @ts-expect-error: changing the profile never answers it.
		const other: ProfileErrorCode = 'last_account';
		expect(PROFILE_ERROR_CODES).toContain(code);
		expect(PROFILE_ERROR_CODES).not.toContain(other);
	});
});
