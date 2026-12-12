// What a member, the host and someone in the audience ask the room to do about the audience: moving
// to it, the host's door option and invitations, and asking for a seat, taking one or turning one
// down. The host removes or blocks someone in it as any member, by id (`removePlayer`, `blockPlayer`).
import type { Action } from './roomActions';

/**
 * Moves a member to the audience, giving up their seat. Their points in a running game stay. The
 * room then sends a new `welcome`, in the audience.
 */
export function moveToAudience(): Action<never> {
	return { type: 'room.to_audience', errors: [] };
}

/**
 * - `public_room`: a public room (`RoomView.public`) has no host, so nobody may.
 * - `not_host`: only the host may.
 * - `bad_option`: not on or off.
 */
export const AUDIENCE_FIRST_ERROR_CODES = ['public_room', 'not_host', 'bad_option'] as const;

export type AudienceFirstErrorCode = (typeof AUDIENCE_FIRST_ERROR_CODES)[number];

/** Turns the host's door option on or off: newcomers join the audience even with free places. */
export function setAudienceFirst(on: boolean): Action<AudienceFirstErrorCode> {
	return { type: 'room.audience_first', payload: { on }, errors: AUDIENCE_FIRST_ERROR_CODES };
}

/**
 * - `public_room`: a public room (`RoomView.public`) has no host, so nobody may: its audience takes
 *   the free places itself.
 * - `not_host`: only the host may.
 * - `bad_target`: no one in the audience.
 * - `game_running`: seats change hands only in the lobby.
 * - `no_seat`: no place to give.
 */
export const INVITE_ERROR_CODES = [
	'public_room',
	'not_host',
	'bad_target',
	'game_running',
	'no_seat',
] as const;

export type InviteErrorCode = (typeof INVITE_ERROR_CODES)[number];

/** The host offers someone in the audience a seat, by id, for them to accept or turn down. */
export function inviteToPlay(player: string): Action<InviteErrorCode> {
	return { type: 'room.invite', payload: { player }, errors: INVITE_ERROR_CODES };
}

/** Raises or lowers the player's hand in the audience: they ask to play. A `crowd` shows it. */
export function raiseHand(up: boolean): Action<never> {
	return { type: 'room.hand', payload: { up }, errors: [] };
}

/**
 * - `no_invite`: no invitation for the player, or no longer.
 * - `game_running`: seats change hands only in the lobby.
 * - `no_seat`: no place to take.
 * - `kicked`: the host blocked the player.
 */
export const ACCEPT_INVITE_ERROR_CODES = [
	'no_invite',
	'game_running',
	'no_seat',
	'kicked',
] as const;

export type AcceptInviteErrorCode = (typeof ACCEPT_INVITE_ERROR_CODES)[number];

/** Takes the seat the host offered. The room then sends a new `welcome`, as a member. */
export function acceptInvite(): Action<AcceptInviteErrorCode> {
	return { type: 'room.accept', errors: ACCEPT_INVITE_ERROR_CODES };
}

/**
 * - `host_picks`: the host gives the places now (`RoomAudience.hostPicks`): raise a hand instead.
 * - `game_running`: seats change hands only in the lobby.
 * - `no_seat`: no place to take.
 * - `kicked`: the host blocked the player.
 */
export const TAKE_SEAT_ERROR_CODES = ['host_picks', 'game_running', 'no_seat', 'kicked'] as const;

export type TakeSeatErrorCode = (typeof TAKE_SEAT_ERROR_CODES)[number];

/**
 * Takes a free place with no invitation, where the room lets the audience: while the view's
 * `audience.hostPicks` is false. The room then sends a new `welcome`, as a member.
 */
export function takeSeat(): Action<TakeSeatErrorCode> {
	return { type: 'room.take_seat', errors: TAKE_SEAT_ERROR_CODES };
}

/** Turns down the host's invitation. */
export function declineInvite(): Action<never> {
	return { type: 'room.decline', errors: [] };
}
