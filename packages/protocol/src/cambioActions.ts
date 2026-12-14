// What a seated player sends the running ¡Cambio!: each microgame's result, with what they did, and
// the host's finish; and the codes each may be refused with.
import type { CambioView } from './cambioView';
import type { Action } from './roomActions';

/**
 * What one input was: a finger, a key or a click going down or up; or a swipe to one side, which
 * the contract keeps for microgames to come.
 */
export const CAMBIO_INPUTS = ['down', 'up', 'left', 'right'] as const;

export type CambioInput = (typeof CAMBIO_INPUTS)[number];

/** One input of a result's log: the microgame's step it happened in, from its play's start, and what it was. */
export type CambioLogEntry = readonly [tick: number, input: CambioInput];

/**
 * In the order the server checks them:
 * - `not_in_game`: no seat in the game; or, checked last, out, or not in this "¡Otra!".
 * - `wrong_phase`: not while a block is played.
 * - `stale`: for a block that is over. Too late: ignore it.
 * - `bad_result`: the microgame isn't one of the block's.
 *
 * A log that isn't one, or a result too early or too late, isn't refused: the server counts it as
 * failed.
 */
export const CAMBIO_RESULT_ERROR_CODES = [
	'not_in_game',
	'wrong_phase',
	'stale',
	'bad_result',
] as const;

export type CambioResultErrorCode = (typeof CAMBIO_RESULT_ERROR_CODES)[number];

/**
 * - `not_in_game`: no seat in the game.
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 *   player seated in the game, but a bot.
 * - `wrong_phase`: not on the podium.
 */
export const CAMBIO_FINISH_ERROR_CODES = ['not_in_game', 'not_host', 'wrong_phase'] as const;

export type CambioFinishErrorCode = (typeof CAMBIO_FINISH_ERROR_CODES)[number];

/** A microgame's result, as the player's device played it. */
export interface CambioResult {
	/** The microgame, by its index in the view's list. */
	readonly i: number;
	/** What the player did, in order, never decreasing in step. */
	readonly log: readonly CambioLogEntry[];
	/** Whether the screen showed it passed. It never changes the verdict. */
	readonly saw: boolean;
}

/**
 * Sends the result of the view's block's microgame `i`, as soon as its play ends, or the player's
 * run in it does, on a miss or with every moment there was cleared: clearing its goal isn't the
 * end, since the microgame goes on until its play ends, and so does the log. Null for an `i`
 * that isn't an index of the block's list, which the server would refuse. Only the first result for
 * a microgame counts: sending one again changes nothing, so it can be sent again after a
 * reconnection.
 */
export function cambioResult(
	view: Pick<CambioView, 'block' | 'list'>,
	{ i, log, saw }: CambioResult,
): Action<CambioResultErrorCode> | null {
	if (!Number.isInteger(i) || i < 0 || i >= view.list.length) return null;
	return {
		type: 'game.result',
		payload: { block: view.block, i, log, saw },
		errors: CAMBIO_RESULT_ERROR_CODES,
	};
}

/**
 * The host, or in a public room anyone seated in the game, leaves the podium now, in `game_over`,
 * and the room goes back to the lobby.
 */
export function cambioFinish(): Action<CambioFinishErrorCode> {
	return { type: 'game.finish', payload: {}, errors: CAMBIO_FINISH_ERROR_CODES };
}
