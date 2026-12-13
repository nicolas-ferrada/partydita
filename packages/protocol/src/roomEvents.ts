// What happened in a room, for a screen to animate or announce: the room's own events and their
// data. A game's own events come in the same list, and are the game's to read.
import { CONTENT_LOCALES, type ContentLocale } from './locales';
import {
	arrayOf,
	nullable,
	number,
	object,
	oneOf,
	present,
	recordOf,
	string,
	type Reader,
} from './parse';
import { PLAYER_ROLES, type PlayerRole } from './roomView';

/** An event as a `state` or an `fx` carries it: the room's own, or a game's. */
export interface RoomEvent {
	readonly type: string;
	/** In the shape its type says. */
	readonly data?: unknown;
}

export const roomEvent: Reader<RoomEvent> = object((event) => ({
	type: event.required('type', string),
	...event.optional('data', present),
}));

interface Member {
	readonly id: string;
}

/**
 * Why a member left, when it wasn't by leaving: away too long, to the audience, or moved with a
 * public room's people to a fuller one.
 */
export const LEAVE_REASONS = ['away', 'audience', 'moved'] as const;

export type LeaveReason = (typeof LEAVE_REASONS)[number];

/** Why the room seated someone from its audience, when it wasn't their own doing or an invitation. */
export const AUDIENCE_SEATED_REASONS = ['live_ended'] as const;

export type AudienceSeatedReason = (typeof AUDIENCE_SEATED_REASONS)[number];

export const GAME_END_REASONS = ['completed', 'not_enough_players', 'host_ended'] as const;

export type GameEndReason = (typeof GAME_END_REASONS)[number];

/** Each of the room's own events, by type, with its data. */
export interface RoomEventData {
	/**
	 * A member's first connection, a seat taken from the audience, or a bot added, by the host or by
	 * a public room itself, which seats its own (`RoomView.public`). A seat taken from the audience
	 * comes after an `audience_seated` with the same `id` in the same message. `team`: they're on
	 * Partydita's team, as the view's `players` say, so that their entrance needn't wait for the
	 * view.
	 */
	readonly player_joined: {
		readonly id: string;
		readonly name: string;
		readonly role: PlayerRole;
		readonly bot?: true;
		readonly team?: true;
	};
	/**
	 * A member left. `away`: they made room for a newcomer in a full room; `audience`: they moved to
	 * the audience.
	 */
	readonly player_left: { readonly id: string; readonly reason?: LeaveReason };
	/** The host removed them. They may come back with the code. */
	readonly player_removed: Member;
	/** The host blocked them, a member or someone in the audience. */
	readonly player_kicked: Member;
	/**
	 * A bot left: the host removed it, the last person left, or a public room took it out as more
	 * people came.
	 */
	readonly bot_removed: Member;
	/** The host changed: handed over, away too long, or gone. Never in a public room, which has none. */
	readonly host_changed: { readonly hostId: string | null };
	readonly player_renamed: { readonly id: string; readonly name: string };
	/** Their avatar or their level changed: the view's `players` has the new one. */
	readonly player_avatar: Member;
	/** Their streamer mode changed. */
	readonly player_live: { readonly id: string; readonly live: boolean };
	/** A finished game raised their level. */
	readonly level_up: { readonly id: string; readonly level: number };
	readonly game_selected: { readonly id: string; readonly options: unknown };
	readonly locale_changed: { readonly locale: ContentLocale };
	/** `players` are the seated ids. */
	readonly game_started: { readonly gameId: string; readonly players: readonly string[] };
	/** Back to the lobby. Scores are empty when the host ended it. */
	readonly game_ended: {
		readonly gameId: string;
		readonly scores: Readonly<Record<string, number>>;
		readonly reason: GameEndReason;
	};
	/** The host's door option: newcomers join the audience even with free places. */
	readonly audience_first: { readonly on: boolean };
	/** The host offered a seat to someone in the audience. */
	readonly audience_invite: Member;
	/**
	 * Someone in the audience took a seat; a `player_joined` follows. `live_ended`: the room seated
	 * them as its stream ended. Missing where they took it themselves or accepted an invitation.
	 */
	readonly audience_seated: { readonly id: string; readonly reason?: AudienceSeatedReason };
	/** The one invited said no. */
	readonly audience_declined: Member;
	/** The audience's vote closed, and its seat played. */
	readonly audience_answered: { readonly key: string };
	/** The points of an earlier audience vote were paid. */
	readonly audience_paid: { readonly key: string };
}

export type RoomEventType = keyof RoomEventData;

/** One of the room's own events, its data checked. */
export type KnownRoomEvent = {
	readonly [Type in RoomEventType]: { readonly type: Type; readonly data: RoomEventData[Type] };
}[RoomEventType];

const member: Reader<Member> = object((data) => ({ id: data.required('id', string) }));

const vote: Reader<{ readonly key: string }> = object((data) => ({
	key: data.required('key', string),
}));

const DATA: { readonly [Type in RoomEventType]: Reader<RoomEventData[Type]> } = {
	player_joined: object((data) => ({
		id: data.required('id', string),
		name: data.required('name', string),
		role: data.required('role', oneOf(PLAYER_ROLES)),
		...data.optional('bot', oneOf([true])),
		...data.optional('team', oneOf([true])),
	})),
	player_left: object((data) => ({
		id: data.required('id', string),
		...data.optional('reason', oneOf(LEAVE_REASONS)),
	})),
	player_removed: member,
	player_kicked: member,
	bot_removed: member,
	host_changed: object((data) => ({ hostId: data.required('hostId', nullable(string)) })),
	player_renamed: object((data) => ({
		id: data.required('id', string),
		name: data.required('name', string),
	})),
	player_avatar: member,
	player_live: object((data) => ({
		id: data.required('id', string),
		live: data.required('live', oneOf([true, false])),
	})),
	level_up: object((data) => ({
		id: data.required('id', string),
		level: data.required('level', number),
	})),
	game_selected: object((data) => ({
		id: data.required('id', string),
		options: data.required('options', present),
	})),
	locale_changed: object((data) => ({ locale: data.required('locale', oneOf(CONTENT_LOCALES)) })),
	game_started: object((data) => ({
		gameId: data.required('gameId', string),
		players: data.required('players', arrayOf(string)),
	})),
	game_ended: object((data) => ({
		gameId: data.required('gameId', string),
		scores: data.required('scores', recordOf(number)),
		reason: data.required('reason', oneOf(GAME_END_REASONS)),
	})),
	audience_first: object((data) => ({ on: data.required('on', oneOf([true, false])) })),
	audience_invite: member,
	audience_seated: object((data) => ({
		id: data.required('id', string),
		...data.optional('reason', oneOf(AUDIENCE_SEATED_REASONS)),
	})),
	audience_declined: member,
	audience_answered: vote,
	audience_paid: vote,
};

/**
 * Reads one of the room's own events. Null for any other type, a game's own or a newer one, which
 * isn't the room's to read. Throws a ProtocolError when a room event's data is off-shape: the view
 * still holds, so the caller can skip the event and go on.
 */
export function readRoomEvent(event: RoomEvent): KnownRoomEvent | null {
	// Only its own keys: a `constructor` event mustn't find Object's.
	if (!Object.prototype.hasOwnProperty.call(DATA, event.type)) return null;
	const type = event.type as RoomEventType;
	const read = DATA[type] as Reader<unknown>;
	return { type, data: read(event.data, `event.${type}.data`) } as KnownRoomEvent;
}
