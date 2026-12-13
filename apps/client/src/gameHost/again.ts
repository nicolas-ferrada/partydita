// "Play again", as the app reads it from the room: whether the room takes it from its game's end, as
// the API's contract says, so that the game's end offers it only there; and whether the game the
// room runs is the same one started again from its podium, a new game for the app, with the same id.
import { GAME_OVER_PHASE, type RoomView } from '@partydita/protocol';
import type { GameEntry } from './registry';

/**
 * Whether the room takes "Play again" from the end of the game `entry` lists, in the room as `view`
 * has it while the game runs: a game the room picks, never one it starts with an action of its own,
 * as the night's awards, and not the night's final, whose end opens the awards instead.
 */
export function offersAgain(
	entry: Pick<GameEntry, 'opens'>,
	view: Pick<RoomView, 'session'>,
): boolean {
	return entry.opens === undefined && view.session.final !== true;
}

/**
 * Whether the room's game, the same one by its id, started again, as "Play again" does: the app last
 * drew it at its podium (`before`), the last phase of any game's, and the room's is another (`now`).
 */
export function playedAgain(before: string | undefined, now: string | undefined): boolean {
	return before === GAME_OVER_PHASE && now !== undefined && now !== GAME_OVER_PHASE;
}
