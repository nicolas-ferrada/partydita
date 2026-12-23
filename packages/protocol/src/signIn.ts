// Signing in by a call of the app's own: as a guest, with Discord in the Activity or a native app,
// and with Google in a native app. A provider account that hasn't accepted terms the server takes
// answers `consent_required` with a pending token (`acceptPendingSignIn`).
import { CONSENT_VERSION } from './consent';
import type { Arrival } from './linkSource';
import type { ContentLocale } from './locales';
import { object, parser, string, type Parse } from './parse';
import type { ApiRequest } from './request';
import type { RoomRef, RoomTicket } from './rooms';
import { authResult, parseAuthResult, type AuthResult } from './session';

export interface GuestRequest extends Partial<Arrival> {
	/** Cleaned and cut by the server (`NICKNAME_MAX_LENGTH`). */
	readonly nickname: string;
	readonly consent: string;
	/**
	 * The key of the character the guest is made wearing (`characterKey`). One a new guest may not
	 * wear, every part not free, is dropped, never refused: the guest wears the one its id gives.
	 */
	readonly character?: string;
	/** Asks the answer to bring the public room the guest would be given, with its socket's ticket. */
	readonly room?: GuestRoomAsk;
}

export interface GuestRoomAsk {
	readonly public: true;
	/** The language of the public rooms to look in, as `publicRoom`'s. */
	readonly locale: ContentLocale;
}

/** A room a sign-in's answer brings, with the ticket that opens its socket. */
export interface GivenRoom extends RoomRef, RoomTicket {}

/** What a guest's sign-in answers. */
export interface GuestResult extends AuthResult {
	/**
	 * The public room asked for, exactly the one `publicRoom` would give the new guest, and a ticket
	 * for its socket, as `getRoomTicket` gives one. Missing where it couldn't come, even when asked
	 * for: `publicRoom` then says why.
	 */
	readonly room?: GivenRoom;
}

const givenRoom = object<GivenRoom>((room) => ({
	roomId: room.required('roomId', string),
	code: room.required('code', string),
	ticket: room.required('ticket', string),
}));

const guestRoom = object((result) => ({ ...result.optional('room', givenRoom) }));

export const parseGuestResult: Parse<GuestResult> = parser((value, at) => ({
	...authResult(value, at),
	...guestRoom(value, at),
}));

/** What a guest starts with, besides their nickname, in the same request. */
export interface GuestStart {
	/** The key of the character they start wearing. */
	readonly character?: string | undefined;
	/** The language of a public room to start in, which the answer then brings, where it can. */
	readonly publicRoom?: ContentLocale | undefined;
}

/**
 * - `bad_nickname`: empty once cleaned. Checked before the consent, so nothing is stored.
 * - `blocked_word`: a word on the moderation list.
 * - `consent_required`: the consent was missing or a version the server doesn't take. Nothing
 *   was created.
 * - `too_many_logins`: too many new guests from this network for now.
 */
export const GUEST_ERROR_CODES = [
	'bad_nickname',
	'blocked_word',
	'consent_required',
	'too_many_logins',
] as const;

export type GuestErrorCode = (typeof GUEST_ERROR_CODES)[number];

/**
 * Creates a guest with the nickname the player chose, in the click that accepts the terms. The
 * session carries the consent. `arrival` says where the player plays and the source of the link
 * that brought them, which the server only counts. `start` says what else the guest starts with,
 * in the same request: their character, and the public room they'd be given, so that no other
 * request waits for this one's answer before the room's socket opens.
 */
export function signInAsGuest(
	nickname: string,
	arrival?: Arrival,
	{ character, publicRoom }: GuestStart = {},
): ApiRequest<GuestResult, GuestErrorCode> {
	const body: GuestRequest = {
		nickname,
		consent: CONSENT_VERSION,
		...arrival,
		...(character === undefined ? {} : { character }),
		...(publicRoom === undefined ? {} : { room: { public: true, locale: publicRoom } }),
	};
	return {
		method: 'POST',
		path: '/api/auth/guest',
		session: 'none',
		body,
		parse: parseGuestResult,
		errors: GUEST_ERROR_CODES,
	};
}

/** The codes every Discord sign-in may answer. */
const DISCORD_ERROR_CODES = [
	'missing_code',
	'bad_code',
	'consent_required',
	'discord_exchange_failed',
	'discord_rate_limited',
	'discord_user_failed',
	'discord_not_configured',
] as const;

export interface DiscordActivityCode {
	/** The code from the Embedded App SDK's `authorize`, with the `identify` scope. */
	readonly code: string;
}

/** What a sign-in inside the Activity answers. */
export interface DiscordActivityLogin extends AuthResult {
	/** Discord's own token, only for the SDK's `authenticate` if the app needs it. Never stored. */
	readonly discordAccessToken: string;
}

const discordAccessToken = object((login) => ({
	discordAccessToken: login.required('discordAccessToken', string),
}));

export const parseDiscordActivityLogin: Parse<DiscordActivityLogin> = parser((value, at) => ({
	...authResult(value, at),
	...discordAccessToken(value, at),
}));

/**
 * - `missing_code` and `bad_code`: no code, or not a Discord one.
 * - `consent_required`: the account hasn't accepted terms the server takes. The body has `pending`.
 * - `profile_failed`: the profile couldn't be created. Retry.
 * - `discord_exchange_failed`: Discord refused the code, expired or used. Authorize again.
 * - `discord_rate_limited`: Discord is limiting the server. Try again in a minute.
 * - `discord_user_failed`: Discord didn't say who the player is. Retry.
 * - `discord_not_configured`: this environment has no Discord sign-in.
 */
export const DISCORD_ACTIVITY_ERROR_CODES = [...DISCORD_ERROR_CODES, 'profile_failed'] as const;

export type DiscordActivityErrorCode = (typeof DISCORD_ACTIVITY_ERROR_CODES)[number];

/**
 * Signs in inside the Activity with the code of Discord's `authorize`. The same Discord account
 * is the same Partydita account everywhere.
 */
export function signInWithDiscordActivity(
	code: string,
): ApiRequest<DiscordActivityLogin, DiscordActivityErrorCode> {
	const body: DiscordActivityCode = { code };
	return {
		method: 'POST',
		path: '/api/auth/discord',
		session: 'none',
		body,
		parse: parseDiscordActivityLogin,
		errors: DISCORD_ACTIVITY_ERROR_CODES,
	};
}

export interface DiscordNativeLogin {
	readonly code: string;
	/** The PKCE verifier: 43 to 128 characters of `[A-Za-z0-9._~-]`. */
	readonly codeVerifier: string;
	/** Exactly `discord-<client id>:/authorize/callback`. */
	readonly redirectUri: string;
}

/**
 * The Activity's codes except `profile_failed`, and also:
 * - `bad_verifier` and `bad_redirect`: not a PKCE verifier, or not the app's redirect.
 * - `unauthorized`: the session sent no longer works. Retry without it, with the same code.
 * - `too_many_logins`: too many sign-ins from this network for now.
 */
export const DISCORD_NATIVE_ERROR_CODES = [
	...DISCORD_ERROR_CODES,
	'bad_verifier',
	'bad_redirect',
	'unauthorized',
	'too_many_logins',
] as const;

export type DiscordNativeErrorCode = (typeof DISCORD_NATIVE_ERROR_CODES)[number];

/**
 * Signs in from a native app with the code of its own PKCE authorization. A guest's session, sent
 * along, becomes the account or merges into it; an account's is ignored.
 */
export function signInWithDiscordNative(
	login: DiscordNativeLogin,
): ApiRequest<AuthResult, DiscordNativeErrorCode> {
	return {
		method: 'POST',
		path: '/api/auth/discord',
		session: 'optional',
		body: login,
		parse: parseAuthResult,
		errors: DISCORD_NATIVE_ERROR_CODES,
	};
}

export interface GoogleNativeLogin {
	/** The ID token from Android's Credential Manager. */
	readonly idToken: string;
	/** The app's own nonce for this sign-in: base64url, 16 to 128 characters. */
	readonly nonce: string;
}

/**
 * - `bad_nonce`: the nonce has the wrong shape.
 * - `unauthorized`: the session sent no longer works. Retry without it, with the same token.
 * - `bad_google_token`: the ID token is invalid, expired, for another app or another nonce.
 * - `consent_required`: the account hasn't accepted terms the server takes. The body has `pending`.
 * - `too_many_logins`: too many sign-ins from this network for now.
 * - `google_failed`: Google couldn't be reached. Retry.
 * - `google_not_configured`: this environment has no Google sign-in.
 */
export const GOOGLE_NATIVE_ERROR_CODES = [
	'bad_nonce',
	'unauthorized',
	'bad_google_token',
	'consent_required',
	'too_many_logins',
	'google_failed',
	'google_not_configured',
] as const;

export type GoogleNativeErrorCode = (typeof GOOGLE_NATIVE_ERROR_CODES)[number];

/**
 * Signs in from a native app with a Google ID token. A guest's session, sent along, becomes the
 * account or merges into it.
 */
export function signInWithGoogleNative(
	login: GoogleNativeLogin,
): ApiRequest<AuthResult, GoogleNativeErrorCode> {
	return {
		method: 'POST',
		path: '/api/auth/google',
		session: 'optional',
		body: login,
		parse: parseAuthResult,
		errors: GOOGLE_NATIVE_ERROR_CODES,
	};
}
