// What a seated player asks of the running Dilemma: the pick, with the dilemma it's for, so that a
// late tap never lands on the next; the host's finish; and the codes each may be refused with.
import type { DilemmaPhaseViews } from './dilemmaView';
import type { Action } from './roomActions';

/**
 * What a pick scores, a game rule the screen says: per other player who picked the same side. Alone
 * on a side, or with no pick, it scores nothing.
 */
export const DILEMMA_POINTS = {
	match: 1,
} as const;

/**
 * Codes any of Dilemma's actions may be refused with, besides any action's (`ACTION_ERROR_CODES`):
 * `not_in_game`, the player has no seat in this game.
 */
export const DILEMMA_ERROR_CODES = ['not_in_game'] as const;

export type DilemmaErrorCode = (typeof DILEMMA_ERROR_CODES)[number];

/**
 * In the order the server checks them:
 * - `too_late`: not in `choose`; or, checked last, after picking closed and its grace.
 * - `stale`: for a dilemma that is over. Too late: ignore it.
 * - `bad_choice`: not 0 or 1.
 */
export const DILEMMA_PICK_ERROR_CODES = [
	...DILEMMA_ERROR_CODES,
	'too_late',
	'stale',
	'bad_choice',
] as const;

export type DilemmaPickErrorCode = (typeof DILEMMA_PICK_ERROR_CODES)[number];

/**
 * - `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 *   player seated in the game, but a bot.
 * - `wrong_phase`: not on the podium.
 */
export const DILEMMA_HOST_ERROR_CODES = [
	...DILEMMA_ERROR_CODES,
	'not_host',
	'wrong_phase',
] as const;

export type DilemmaHostErrorCode = (typeof DILEMMA_HOST_ERROR_CODES)[number];

/**
 * Picks a side of the view's dilemma, in `choose`: 0 for its first option, 1 for its second. Null
 * for any other choice, which the server would refuse. Picking again switches sides, and the same
 * side again changes nothing.
 */
export function dilemmaPick(
	view: Pick<DilemmaPhaseViews['choose'], 'index'>,
	choice: number,
): Action<DilemmaPickErrorCode> | null {
	if (choice !== 0 && choice !== 1) return null;
	return {
		type: 'game.pick',
		payload: { index: view.index, choice },
		errors: DILEMMA_PICK_ERROR_CODES,
	};
}

/**
 * The host, or in a public room anyone seated in the game, leaves the podium now, in `game_over`,
 * and the room goes back to the lobby.
 */
export function dilemmaFinish(): Action<DilemmaHostErrorCode> {
	return { type: 'game.finish', payload: {}, errors: DILEMMA_HOST_ERROR_CODES };
}
