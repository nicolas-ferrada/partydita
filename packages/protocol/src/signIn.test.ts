import { describe, expect, it } from 'vitest';
import { CONSENT_VERSION } from './consent';
import { ProtocolError } from './parse';
import {
	DISCORD_ACTIVITY_ERROR_CODES,
	DISCORD_NATIVE_ERROR_CODES,
	GUEST_ERROR_CODES,
	parseDiscordActivityLogin,
	parseGuestResult,
	signInAsGuest,
	signInWithDiscordActivity,
	signInWithDiscordNative,
	signInWithGoogleNative,
	type DiscordActivityErrorCode,
	type GuestErrorCode,
} from './signIn';

const user = {
	id: '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11',
	name: 'Luna',
	kind: 'user',
	avatar: 'u:1k9xq3zf',
	character: null,
	level: 4,
};
const login = { session: 'a.b.c', user, discordAccessToken: 'discord-token' };

describe('parseDiscordActivityLogin', () => {
	it('reads the session, the player and Discord’s token', () => {
		expect(parseDiscordActivityLogin(login)).toEqual(login);
	});

	it('ignores fields it doesn’t know', () => {
		expect(parseDiscordActivityLogin({ ...login, scope: 'identify' })).toEqual(login);
	});

	it('refuses an answer without Discord’s token, or off-shape', () => {
		const { session } = login;
		for (const body of [
			{ session, user },
			{ ...login, discordAccessToken: 1 },
			{ ...login, user: {} },
		]) {
			expect(() => parseDiscordActivityLogin(body)).toThrow(ProtocolError);
		}
	});
});

describe('parseGuestResult', () => {
	const guest = { session: 'a.b.c', user: { ...user, kind: 'guest', avatar: null, level: 1 } };
	const room = { roomId: 'a'.repeat(64), code: 'ABCD', ticket: 't.i.k' };

	it('reads the session and the player, with the public room and its ticket where it came', () => {
		expect(parseGuestResult(guest)).toStrictEqual(guest);
		expect(parseGuestResult({ ...guest, room })).toStrictEqual({ ...guest, room });
	});

	it('ignores what it doesn’t know, in the room too', () => {
		expect(parseGuestResult({ ...guest, room: { ...room, seat: 2 }, extra: 1 })).toStrictEqual({
			...guest,
			room,
		});
	});

	it('refuses a room without its ticket, or off-shape', () => {
		for (const off of [{ roomId: room.roomId, code: room.code }, { ...room, ticket: 1 }, 'ABCD']) {
			expect(() => parseGuestResult({ ...guest, room: off })).toThrow(ProtocolError);
		}
	});
});

describe('the sign-ins', () => {
	it('send a guest’s nickname with the consent, and no session', () => {
		expect(signInAsGuest('Luna')).toMatchObject({
			method: 'POST',
			path: '/api/auth/guest',
			session: 'none',
			body: { nickname: 'Luna', consent: CONSENT_VERSION },
		});
	});

	it('send where a guest plays and the link’s source with the nickname, only where it has them', () => {
		expect(signInAsGuest('Luna', { platform: 'android', from: 'ad-tiktok' }).body).toStrictEqual({
			nickname: 'Luna',
			consent: CONSENT_VERSION,
			platform: 'android',
			from: 'ad-tiktok',
		});
		expect(signInAsGuest('Luna', { platform: 'web' }).body).toStrictEqual({
			nickname: 'Luna',
			consent: CONSENT_VERSION,
			platform: 'web',
		});
		expect(signInAsGuest('Luna').body).toStrictEqual({
			nickname: 'Luna',
			consent: CONSENT_VERSION,
		});
	});

	it('send the character and the public room a guest starts with, only where it has them', () => {
		expect(
			signInAsGuest('Luna', { platform: 'web' }, { character: 'lime.cap.sky', publicRoom: 'pt' })
				.body,
		).toStrictEqual({
			nickname: 'Luna',
			consent: CONSENT_VERSION,
			platform: 'web',
			character: 'lime.cap.sky',
			room: { public: true, locale: 'pt' },
		});
		expect(signInAsGuest('Luna', undefined, { publicRoom: 'es' }).body).toStrictEqual({
			nickname: 'Luna',
			consent: CONSENT_VERSION,
			room: { public: true, locale: 'es' },
		});
		expect(
			signInAsGuest('Luna', undefined, { character: undefined, publicRoom: undefined }).body,
		).toStrictEqual({ nickname: 'Luna', consent: CONSENT_VERSION });
	});

	it('send the Activity’s code with no session, and a native app’s with the guest’s', () => {
		expect(signInWithDiscordActivity('code')).toMatchObject({
			path: '/api/auth/discord',
			session: 'none',
			body: { code: 'code' },
		});
		const native = {
			code: 'code',
			codeVerifier: 'v'.repeat(43),
			redirectUri: 'discord-1:/authorize/callback',
		};
		expect(signInWithDiscordNative(native)).toMatchObject({
			path: '/api/auth/discord',
			session: 'optional',
			body: native,
		});
		const google = { idToken: 'id-token', nonce: 'n'.repeat(16) };
		expect(signInWithGoogleNative(google)).toMatchObject({
			path: '/api/auth/google',
			session: 'optional',
			body: google,
		});
	});

	it('type each one’s codes apart', () => {
		const guest: GuestErrorCode = 'blocked_word';
		// @ts-expect-error: a guest's sign-in never answers it.
		const notGuest: GuestErrorCode = 'discord_rate_limited';
		const activity: DiscordActivityErrorCode = 'profile_failed';
		// @ts-expect-error: inside the Activity, there is no session to refuse.
		const notActivity: DiscordActivityErrorCode = 'unauthorized';
		expect(GUEST_ERROR_CODES).toContain(guest);
		expect(GUEST_ERROR_CODES).not.toContain(notGuest);
		expect(DISCORD_ACTIVITY_ERROR_CODES).toContain(activity);
		expect(DISCORD_ACTIVITY_ERROR_CODES).not.toContain(notActivity);
		expect(DISCORD_NATIVE_ERROR_CODES).toContain('unauthorized');
		expect(DISCORD_NATIVE_ERROR_CODES).not.toContain('profile_failed');
	});
});
