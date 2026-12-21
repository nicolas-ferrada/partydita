// Getting into a room over HTTP: creating one, the player's own, a public one, finding one by its
// code, the Activity's room, and a ticket to open its socket.
import type { ContentLocale } from './locales';
import { object, parser, string, type Parse, type Reader } from './parse';
import type { ApiRequest } from './request';

/** A room, as every way into one answers it. */
export interface RoomRef {
	/** The room's id, which its ticket and its socket take. */
	readonly roomId: string;
	/** The invite code, in capitals. */
	readonly code: string;
}

/** A room as a message names it, where the server sends the player on to it. */
export const roomRef: Reader<RoomRef> = object((room) => ({
	roomId: room.required('roomId', string),
	code: room.required('code', string),
}));

export const parseRoomRef: Parse<RoomRef> = parser(roomRef);

/** How many letters a room's code has. */
export const ROOM_CODE_LENGTH = 4;

const ROOM_CODE = new RegExp(`^[A-Z]{${ROOM_CODE_LENGTH}}$`);

/**
 * A room's code as a player typed it, or as a link carried it, in the API's shape: in capitals,
 * without the spaces around it. Undefined for text that isn't a code's letters, which would only
 * spend one of the player's tries at a code.
 */
export function roomCode(text: string): string | undefined {
	const code = text.trim().toUpperCase();
	return ROOM_CODE.test(code) ? code : undefined;
}

export interface NewRoom {
	/** The language of the room's content, used only if a room is created now. */
	readonly locale: ContentLocale;
	/**
	 * Asks for the player's own room, given back while it's still theirs; only otherwise is a new one
	 * created, which becomes their own. Without it, a new room is always created.
	 */
	readonly mine?: true;
}

/**
 * - `too_many_rooms`: this player created too many rooms lately. Only where a room is created now.
 * - `servers_full`: no room for new rooms right now. Try again later. Only where a room is created
 *   now.
 * - `banned` (403): the player's account is suspended (`BANNED`), even where their own room would
 *   be given back.
 */
export const CREATE_ROOM_ERROR_CODES = ['too_many_rooms', 'servers_full', 'banned'] as const;

export type CreateRoomErrorCode = (typeof CREATE_ROOM_ERROR_CODES)[number];

/**
 * The player's own room: the last one they created, given back while it's still theirs, the same
 * on a reload, in another tab or on another device. It stops being theirs once anyone else is in
 * it, it expired, or its host blocked them there, and then a new one is created, its content in
 * `locale`, normally the player's own language, which the host can change later; it becomes their
 * own. The first to connect to a new room becomes its host. A public room is never their own.
 */
export function myRoom(locale: ContentLocale): ApiRequest<RoomRef, CreateRoomErrorCode> {
	const body: NewRoom = { locale, mine: true };
	return {
		method: 'POST',
		path: '/api/rooms',
		session: 'required',
		body,
		parse: parseRoomRef,
		errors: CREATE_ROOM_ERROR_CODES,
	};
}

export interface PublicRoomAsk {
	readonly public: true;
	/**
	 * The language of the public rooms to look in, normally the player's own: a public room in the
	 * other is never given.
	 */
	readonly locale: ContentLocale;
	/** A room's id never to give: the public room the player just left, or one that blocked them. */
	readonly skip?: string;
}

/**
 * - `bad_room`: `skip` isn't a room's id.
 * - `too_many_rooms`: this player asked for public rooms too often lately. Let them try again from
 *   the screen, or go to their own room.
 * - `servers_full`: a new public room had to open, and there's no room for new rooms right now.
 *   Being given one already open never answers it.
 * - `banned` (403): the player's account is suspended (`BANNED`).
 */
export const PUBLIC_ROOM_ERROR_CODES = [
	'bad_room',
	'too_many_rooms',
	'servers_full',
	'banned',
] as const;

export type PublicRoomErrorCode = (typeof PUBLIC_ROOM_ERROR_CODES)[number];

/**
 * A public room, where a player who comes alone meets strangers who speak their language: the one
 * they're already a member of, or else one the server picks with a free place, opening a new one
 * only when none fits. Never `skip`, and never the player's own room, which it leaves as it was. A
 * public room stays public, in its language, for its whole life.
 */
export function publicRoom(
	locale: ContentLocale,
	skip?: string,
): ApiRequest<RoomRef, PublicRoomErrorCode> {
	const body: PublicRoomAsk =
		skip === undefined ? { public: true, locale } : { public: true, locale, skip };
	return {
		method: 'POST',
		path: '/api/rooms',
		session: 'required',
		body,
		parse: parseRoomRef,
		errors: PUBLIC_ROOM_ERROR_CODES,
	};
}

/**
 * - `room_not_found`: no live room has that code.
 * - `too_many_attempts`: too many wrong codes lately. Wait a few minutes.
 */
export const ROOM_BY_CODE_ERROR_CODES = ['room_not_found', 'too_many_attempts'] as const;

export type RoomByCodeErrorCode = (typeof ROOM_BY_CODE_ERROR_CODES)[number];

/** Finds the room with an invite code, in any case. */
export function findRoomByCode(code: string): ApiRequest<RoomRef, RoomByCodeErrorCode> {
	return {
		method: 'GET',
		path: `/api/rooms/by-code/${encodeURIComponent(code)}`,
		session: 'required',
		parse: parseRoomRef,
		errors: ROOM_BY_CODE_ERROR_CODES,
	};
}

export interface ActivityInstance {
	/** The Embedded App SDK's `instanceId`. */
	readonly instanceId: string;
	/** The content's language, used only if the room is created now. */
	readonly locale: ContentLocale;
}

/**
 * - `bad_instance`: the instance id has the wrong shape.
 * - `discord_login_required`: the session didn't come from a Discord sign-in.
 * - `not_in_instance`: Discord says the player isn't in that instance.
 * - `instance_check_failed`: Discord couldn't be asked. Retry.
 * - `instance_check_unavailable`: this environment can't check instances.
 * - `too_many_rooms`: this player asked for an instance's room too often lately. Let them try again
 *   from the screen.
 * - `banned` (403): the player's account is suspended (`BANNED`).
 */
export const ACTIVITY_ROOM_ERROR_CODES = [
	'bad_instance',
	'discord_login_required',
	'not_in_instance',
	'instance_check_failed',
	'instance_check_unavailable',
	'too_many_rooms',
	'banned',
] as const;

export type ActivityRoomErrorCode = (typeof ACTIVITY_ROOM_ERROR_CODES)[number];

/**
 * The room of a Discord Activity's instance, created if it has none yet: everyone in the same
 * instance lands in the same room.
 */
export function getActivityRoom(
	instance: ActivityInstance,
): ApiRequest<RoomRef, ActivityRoomErrorCode> {
	return {
		method: 'POST',
		path: '/api/rooms/discord',
		session: 'required',
		body: instance,
		parse: parseRoomRef,
		errors: ACTIVITY_ROOM_ERROR_CODES,
	};
}

/** What opens a room's socket in place of the session, which never goes in a URL. */
export interface RoomTicket {
	/** Short-lived and for this room only: every connection, and every reconnection, takes a new one. */
	readonly ticket: string;
}

export const parseRoomTicket: Parse<RoomTicket> = parser(
	object((ticket) => ({ ticket: ticket.required('ticket', string) })),
);

/**
 * - `bad_room`: not a room id.
 * - `too_many_tickets`: too many connections lately. Let the player try again from the screen,
 *   never on a timer.
 * - `banned` (403): the player's account is suspended (`BANNED`).
 * - `session_revoked` (401): the session's account no longer exists. Forget the session.
 */
export const ROOM_TICKET_ERROR_CODES = [
	'bad_room',
	'too_many_tickets',
	'banned',
	'session_revoked',
] as const;

export type RoomTicketErrorCode = (typeof ROOM_TICKET_ERROR_CODES)[number];

/**
 * A ticket to open a room's socket. Renew the session first when it's near its `exp`
 * (`TICKET_RENEWAL_MARGIN_MS`).
 */
export function getRoomTicket(roomId: string): ApiRequest<RoomTicket, RoomTicketErrorCode> {
	return {
		method: 'POST',
		path: `/api/rooms/${encodeURIComponent(roomId)}/ticket`,
		session: 'required',
		parse: parseRoomTicket,
		errors: ROOM_TICKET_ERROR_CODES,
	};
}
