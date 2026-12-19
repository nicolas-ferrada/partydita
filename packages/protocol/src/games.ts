// What every game shares: the ids the room names its games by, the audience's seat, the podium every
// game ends in, and the codes several games' actions may be refused with.

/**
 * The games, in the order the lobby lists them. The night's awards come last, after every game the
 * night plays, since they close it: a new game goes before them.
 */
export const GAME_IDS = [
	'shuffle',
	'impostor',
	'tutti_frutti',
	'rate',
	'dilemma',
	'hidden_word',
	'quiz',
	'twenty_one',
	'doodle_chain',
	'cambio',
	'awards',
] as const;

export type GameId = (typeof GAME_IDS)[number];

/** The games the host may pick in the lobby. The awards aren't picked: the host starts them. */
export type SelectableGameId = Exclude<GameId, 'awards'>;

/**
 * Each game's fewest players, as the API's games table gives them, the room's bots counted where
 * they play it, never the audience's seat. Only for what a screen shows: whether a game can start
 * is the server's answer (`not_enough_players`).
 */
export const GAME_MIN_PLAYERS: Readonly<Record<GameId, number>> = {
	shuffle: 2,
	impostor: 3,
	tutti_frutti: 2,
	rate: 3,
	dilemma: 3,
	hidden_word: 2,
	quiz: 2,
	twenty_one: 2,
	doodle_chain: 3,
	cambio: 2,
	awards: 1,
};

/**
 * The persons a game needs besides its fewest players, where it needs any, as the API's games table
 * gives them: the room's bots it seats count toward its fewest players, never toward these. Only for
 * what a screen shows: whether a game can start is the server's answer (`not_enough_players`). The
 * table names none now, and the API keeps the way open for a game that will.
 */
export const GAME_MIN_PERSONS: Readonly<Partial<Record<GameId, number>>> = {};

/**
 * A game's id as the room gives it, or null for one this app doesn't know, as a newer server's:
 * never a failure, since the room goes on with it.
 */
export function readGameId(id: string): GameId | null {
	return (GAME_IDS as readonly string[]).includes(id) ? (id as GameId) : null;
}

/**
 * The audience's seat, which plays as one more player in the games' views, scores and results. It
 * has no profile and isn't one of the room's members.
 */
export const AUDIENCE_SEAT = '@publico';

/**
 * The podium phase every game ends in, but the awards. The host, or in a public room anyone seated
 * in the game, may leave it early where the game lets them; then the room sends `game_ended` and
 * goes back to the lobby.
 */
export const GAME_OVER_PHASE = 'game_over';

/**
 * Codes several games' actions may be refused with, besides any action's (`ACTION_ERROR_CODES`):
 * - `not_in_game`: the player has no seat in this game.
 * - `wrong_phase`: not now, in this phase.
 * - `stale`: for a round, turn, question or index that is over.
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 *   player seated in the game, but a bot, where the action moves on from what's already over.
 * - `public_room`: an action that cuts someone else short, which in a public room nobody may.
 * - `unknown_action`: no such action in this game.
 */
export const GAME_ERROR_CODES = [
	'not_in_game',
	'wrong_phase',
	'stale',
	'not_host',
	'public_room',
	'unknown_action',
] as const;

export type GameErrorCode = (typeof GAME_ERROR_CODES)[number];

/**
 * The codes that say an action came too late, for a round, turn or phase that is over: the game's
 * own `stale`, or the room's `stale_action`. Either is ignored, with nothing to tell the player.
 */
export const STALE_ERROR_CODES = ['stale', 'stale_action'] as const;

export type StaleErrorCode = (typeof STALE_ERROR_CODES)[number];
