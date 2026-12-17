// What a player asks the room to do: each action described for the room connection to send as an
// `act`, with the error codes it may be refused with. Nothing here sends it.
import type { SelectableGameId } from './games';
import type { ContentLocale } from './locales';

/**
 * An intention, sent as an `act`. The server checks everything (whose turn, the phase, the role,
 * the values), and a refused action changes nothing.
 */
export interface Action<Code extends string> {
	/** `room.<action>` for the room, `game.<action>` for the running game. */
	readonly type: string;
	readonly payload?: unknown;
	/** The codes it may be refused with besides those any action may (`ACTION_ERROR_CODES`). */
	readonly errors: readonly Code[];
}

/**
 * The shortest `cid` an action may carry. It's random, and unique for this player: a retry with
 * the same `cid` is never applied twice.
 */
export const ACTION_ID_MIN_LENGTH = 8;

/**
 * Codes any action may be refused with:
 * - `not_member`: this socket isn't a member of the room.
 * - `unknown_action`: no such action.
 * - `stale_action`: the room's `step` moved on since the view the player acted on. Too late:
 *   ignore it.
 * - `spectator`: a spectator tried a game's action.
 * - `no_game`: a game's action with no game running.
 * - `rate_limited`: too many actions too fast. Drop it, and let the player try again.
 * - `not_due`: `room.advance` before the phase's deadline passed.
 */
export const ACTION_ERROR_CODES = [
	'not_member',
	'unknown_action',
	'stale_action',
	'spectator',
	'no_game',
	'rate_limited',
	'not_due',
] as const;

export type ActionErrorCode = (typeof ACTION_ERROR_CODES)[number];

/**
 * Leaves the room for good, giving up the seat, or the audience. Then close the socket normally. In
 * the audience, the room answers with an `ack` and closes the socket normally itself.
 */
export function leaveRoom(): Action<never> {
	return { type: 'room.leave', errors: [] };
}

/**
 * - `not_member`: only a member of the room, never its audience.
 * - `no_move`: no move is on its way, or its time is up.
 */
export const STAY_ERROR_CODES = ['not_member', 'no_move'] as const;

export type StayErrorCode = (typeof STAY_ERROR_CODES)[number];

/**
 * "Stay", on a public room's move notice (`RoomView.move`): the player stays in this room when the
 * others go, and isn't offered another move for a while. Sending it again changes nothing.
 */
export function stayInRoom(): Action<StayErrorCode> {
	return { type: 'room.stay', errors: STAY_ERROR_CODES };
}

/**
 * - `public_room`: a public room (`RoomView.public`) has no host, so nobody may.
 * - `not_host`: only the host may.
 * - `bad_target`: not a person in the room.
 * - `player_offline`: they're away.
 */
export const TRANSFER_HOST_ERROR_CODES = [
	'public_room',
	'not_host',
	'bad_target',
	'player_offline',
] as const;

export type TransferHostErrorCode = (typeof TRANSFER_HOST_ERROR_CODES)[number];

/** Hands the host's role to a connected person. */
export function transferHost(to: string): Action<TransferHostErrorCode> {
	return { type: 'room.transfer_host', payload: { to }, errors: TRANSFER_HOST_ERROR_CODES };
}

/**
 * - `public_room`: a public room (`RoomView.public`) has no host, so nobody may.
 * - `not_host`: only the host may.
 * - `bad_target`: the host themselves, a bot, or no one in the room or its audience.
 * - `too_few_players`: it would leave the running game below its minimum.
 */
export const REMOVE_PLAYER_ERROR_CODES = [
	'public_room',
	'not_host',
	'bad_target',
	'too_few_players',
] as const;

export type RemovePlayerErrorCode = (typeof REMOVE_PLAYER_ERROR_CODES)[number];

/**
 * Takes a member, or someone in the audience, out of the room, by id. They may come back with the
 * code. In a running game, a member keeps their points and their place in the result. Taking out
 * someone in the audience is answered with an `ack`, with no event.
 */
export function removePlayer(player: string): Action<RemovePlayerErrorCode> {
	return { type: 'room.remove', payload: { player }, errors: REMOVE_PLAYER_ERROR_CODES };
}

/**
 * Takes a member, or someone in the audience, out of the room for as long as it lives, by id, as
 * `removePlayer` does otherwise.
 */
export function blockPlayer(player: string): Action<RemovePlayerErrorCode> {
	return { type: 'room.block', payload: { player }, errors: REMOVE_PLAYER_ERROR_CODES };
}

export const REPORT_REASONS = ['name', 'avatar', 'behavior', 'other'] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

/**
 * - `bad_target`: a bot, oneself, or no one in the room.
 * - `bad_reason`: not one of the reasons.
 */
export const REPORT_ERROR_CODES = ['bad_target', 'bad_reason'] as const;

export type ReportErrorCode = (typeof REPORT_ERROR_CODES)[number];

/**
 * Reports a player, for a person to review later. It shows nothing to the room: the answer is an
 * `ack`, and a repeat is ignored.
 */
export function reportPlayer(player: string, reason: ReportReason): Action<ReportErrorCode> {
	return { type: 'room.report', payload: { player, reason }, errors: REPORT_ERROR_CODES };
}

/**
 * - `bad_nickname`: empty once cleaned.
 * - `blocked_word`: a word on the moderation list, a stricter one while someone streams.
 * - `rate_limited`: renamed too soon after the last time.
 */
export const RENAME_ERROR_CODES = ['bad_nickname', 'blocked_word', 'rate_limited'] as const;

export type RenameErrorCode = (typeof RENAME_ERROR_CODES)[number];

/** Changes the player's name in this room only, by the nickname's rules. */
export function renameInRoom(name: string): Action<RenameErrorCode> {
	return { type: 'room.rename', payload: { name }, errors: RENAME_ERROR_CODES };
}

/**
 * - `bad_avatar`: not an avatar key.
 * - `rate_limited`: changed too soon after the last time.
 */
export const ROOM_AVATAR_ERROR_CODES = ['bad_avatar', 'rate_limited'] as const;

export type RoomAvatarErrorCode = (typeof ROOM_AVATAR_ERROR_CODES)[number];

/**
 * Shows a new avatar in the room right away. Save it to the profile first, and send the key its
 * new session carries.
 */
export function setRoomAvatar(avatar: string | null): Action<RoomAvatarErrorCode> {
	return { type: 'room.set_avatar', payload: { avatar }, errors: ROOM_AVATAR_ERROR_CODES };
}

/**
 * - `bad_character`: not a character's key.
 * - `rate_limited`: changed too soon after the last time. The character's pace is its own, apart
 *   from the avatar's, so the two may go one after the other.
 */
export const ROOM_CHARACTER_ERROR_CODES = ['bad_character', 'rate_limited'] as const;

export type RoomCharacterErrorCode = (typeof ROOM_CHARACTER_ERROR_CODES)[number];

/**
 * Shows a new 3D character in the room right away, or none with null. Save it to the profile first,
 * and send the key its new session carries, as it came.
 */
export function setRoomCharacter(character: string | null): Action<RoomCharacterErrorCode> {
	return {
		type: 'room.set_character',
		payload: { character },
		errors: ROOM_CHARACTER_ERROR_CODES,
	};
}

/**
 * - `bad_live`: `on` isn't a boolean.
 * - `rate_limited`: switched too soon after the last time.
 */
export const LIVE_ERROR_CODES = ['bad_live', 'rate_limited'] as const;

export type LiveErrorCode = (typeof LIVE_ERROR_CODES)[number];

/**
 * Turns the player's streamer mode on or off in this room, as the device has it now. Every socket
 * carries it too (`roomSocketPath`'s `live`).
 */
export function setLive(on: boolean): Action<LiveErrorCode> {
	return { type: 'room.live', payload: { on }, errors: LIVE_ERROR_CODES };
}

/** `not_due`: the room's own clock says the phase isn't due yet. */
export const ADVANCE_ERROR_CODES = ['not_due'] as const;

export type AdvanceErrorCode = (typeof ADVANCE_ERROR_CODES)[number];

/**
 * The overdue nudge (`OVERDUE_NUDGE`): closes a phase whose deadline passed, in case the room's
 * timer was lost. Nobody can close a phase early with it.
 */
export function advanceRoom(): Action<AdvanceErrorCode> {
	return { type: 'room.advance', errors: ADVANCE_ERROR_CODES };
}

/**
 * - `public_room`: a public room (`RoomView.public`) always plays the normal Zapping at its
 *   defaults, so nobody may pick another game or other options there.
 * - `not_host`: only the host may.
 * - `in_game`: only in the lobby.
 * - `unknown_game`: no such game, or one that can't be picked.
 * - `bad_options`: an option out of its range.
 */
export const SELECT_GAME_ERROR_CODES = [
	'public_room',
	'not_host',
	'in_game',
	'unknown_game',
	'bad_options',
] as const;

export type SelectGameErrorCode = (typeof SELECT_GAME_ERROR_CODES)[number];

/**
 * Picks the game the room plays next, at its defaults. A game with options of its own has a builder
 * that checks them, such as `selectImpostor`.
 */
export function selectGame(gameId: SelectableGameId): Action<SelectGameErrorCode> {
	return { type: 'room.select_game', payload: { gameId }, errors: SELECT_GAME_ERROR_CODES };
}

/**
 * - `public_room`: a public room (`RoomView.public`) keeps its language, so nobody may.
 * - `not_host`: only the host may.
 * - `in_game`: only in the lobby.
 * - `bad_locale`: not one of the content languages.
 */
export const SET_LOCALE_ERROR_CODES = ['public_room', 'not_host', 'in_game', 'bad_locale'] as const;

export type SetLocaleErrorCode = (typeof SET_LOCALE_ERROR_CODES)[number];

/** Sets the language of the games' content, from the next game on. */
export function setRoomLocale(locale: ContentLocale): Action<SetLocaleErrorCode> {
	return { type: 'room.set_locale', payload: { locale }, errors: SET_LOCALE_ERROR_CODES };
}

/**
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), any member seated in
 *   it too, but a bot.
 * - `in_game`: a game is running already.
 * - `no_game_selected`: no game picked.
 * - `unknown_game`: the game picked isn't played anymore.
 * - `not_enough_players` and `too_many_players`: the players connected, and the bots that would
 *   sit, are fewer or more than the game takes.
 * - `moving`: a public room's move is going (`RoomView.move`): try again once it's gone.
 */
export const START_GAME_ERROR_CODES = [
	'not_host',
	'in_game',
	'no_game_selected',
	'unknown_game',
	'not_enough_players',
	'too_many_players',
	'moving',
] as const;

export type StartGameErrorCode = (typeof START_GAME_ERROR_CODES)[number];

/**
 * Starts the game picked, seating the players who are connected and the bots that play it. The rest
 * watch. In a public room, it seats those at its table (`RoomPlayer.atTable`), and sits whoever
 * sends it there first; while it counts down to start it by itself (`RoomView.startAt`), it starts
 * it now.
 */
export function startGame(): Action<StartGameErrorCode> {
	return { type: 'room.start', errors: START_GAME_ERROR_CODES };
}

/** `bad_option`: `on` isn't a boolean. */
export const SIT_ERROR_CODES = ['bad_option'] as const;

export type SitErrorCode = (typeof SIT_ERROR_CODES)[number];

/**
 * In a public room (`RoomView.public`), sits the player at its table, "Play", or stands them up,
 * back to the plaza: only those at it play its next game (`RoomPlayer.atTable`). Mid-game it changes
 * only who plays the next one, or the Zapping's next round. A change comes back as a `state`; the
 * same again, and anything in another room, where everyone plays, as an `ack`.
 */
export function sitAtTable(on: boolean): Action<SitErrorCode> {
	return { type: 'room.sit', payload: { on }, errors: SIT_ERROR_CODES };
}

/**
 * - `no_game`: too late, the podium ended first.
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), any member seated in
 *   the game, but a bot.
 * - `spectator`: one who only watched the game.
 * - `wrong_phase`: only on a game's podium (`GAME_OVER_PHASE`).
 * - `no_game_selected`, `unknown_game`, `not_enough_players` and `too_many_players`: as starting it
 *   would be refused (`START_GAME_ERROR_CODES`).
 * - `servers_full`: no room for the game on the servers now.
 */
export const AGAIN_ERROR_CODES = [
	'no_game',
	'not_host',
	'spectator',
	'wrong_phase',
	'no_game_selected',
	'unknown_game',
	'not_enough_players',
	'too_many_players',
	'servers_full',
] as const;

export type AgainErrorCode = (typeof AGAIN_ERROR_CODES)[number];

/**
 * "Play again", from a game's podium: the room starts the same game again at once, with the same
 * options, with no lobby between, its `game_ended` and then its `game_started` in one `state`. In a
 * public room, it sits whoever sends it at the table too. On the night's final
 * (`RoomSession.final`), it opens the awards instead. A refused one changes nothing, and the podium
 * goes on.
 */
export function playAgain(): Action<AgainErrorCode> {
	return { type: 'room.again', errors: AGAIN_ERROR_CODES };
}

/**
 * - `public_room`: a public room (`RoomView.public`) has no host, so nobody may: its games end by
 *   their own deadlines.
 * - `not_host`: only the host may.
 * - `no_game`: no game running.
 */
export const END_GAME_ERROR_CODES = ['public_room', 'not_host', 'no_game'] as const;

export type EndGameErrorCode = (typeof END_GAME_ERROR_CODES)[number];

/** Ends the running game now, back to the lobby, with no scores. */
export function endGame(): Action<EndGameErrorCode> {
	return { type: 'room.end_game', errors: END_GAME_ERROR_CODES };
}

/**
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), any member seated in
 *   it too, but a bot.
 * - `in_game`: only in the lobby.
 * - `unknown_game`: no such game.
 * - `no_awards_yet`: the night hasn't played enough yet (`RoomSession`).
 * - `moving`: a public room's move is going (`RoomView.move`): try again once it's gone.
 */
export const OPEN_AWARDS_ERROR_CODES = [
	'not_host',
	'in_game',
	'unknown_game',
	'no_awards_yet',
	'moving',
] as const;

export type OpenAwardsErrorCode = (typeof OPEN_AWARDS_ERROR_CODES)[number];

/**
 * Starts the night's awards, which are never picked, once the room's `session.played` reaches its
 * `awardsFrom`. It seats the people connected, never the bots; the rest watch. The night starts
 * again from it, and the game picked stays picked.
 */
export function openAwards(): Action<OpenAwardsErrorCode> {
	return { type: 'room.awards', errors: OPEN_AWARDS_ERROR_CODES };
}

/**
 * - `public_room`: a public room (`RoomView.public`) seats its bots by itself, so nobody may.
 * - `not_host`: only the host may.
 * - `in_game`: only in the lobby.
 * - `room_full`: no place for one more.
 * - `too_many_bots`: the room has all its bots (`RoomBots.max`).
 */
export const ADD_BOT_ERROR_CODES = [
	'public_room',
	'not_host',
	'in_game',
	'room_full',
	'too_many_bots',
] as const;

export type AddBotErrorCode = (typeof ADD_BOT_ERROR_CODES)[number];

/** Seats the next free bot in the room. */
export function addBot(): Action<AddBotErrorCode> {
	return { type: 'room.add_bot', errors: ADD_BOT_ERROR_CODES };
}

/**
 * - `public_room`: a public room (`RoomView.public`) takes its bots out by itself, so nobody may.
 * - `not_host`: only the host may.
 * - `in_game`: only in the lobby.
 * - `bad_target`: not one of the room's bots.
 */
export const REMOVE_BOT_ERROR_CODES = ['public_room', 'not_host', 'in_game', 'bad_target'] as const;

export type RemoveBotErrorCode = (typeof REMOVE_BOT_ERROR_CODES)[number];

/** Takes a bot out of the room, by its id. */
export function removeBot(player: string): Action<RemoveBotErrorCode> {
	return { type: 'room.remove_bot', payload: { player }, errors: REMOVE_BOT_ERROR_CODES };
}

/**
 * - `not_allowed`: the game doesn't let the player read that blob now, whether or not it exists.
 * - `unknown_blob`: one it lets them read that isn't there.
 */
export const READ_BLOB_ERROR_CODES = ['not_allowed', 'unknown_blob'] as const;

export type ReadBlobErrorCode = (typeof READ_BLOB_ERROR_CODES)[number];

/**
 * Asks for one of the running game's blobs, by the id its view names it by: the answer is a `blob`
 * message with the action's `cid`, to this socket alone. Reading changes nothing, and counts toward
 * the actions' rate as any other: what was read is kept for the game's life, never asked again.
 */
export function readBlob(id: string): Action<ReadBlobErrorCode> {
	return { type: 'room.blob', payload: { id }, errors: READ_BLOB_ERROR_CODES };
}
