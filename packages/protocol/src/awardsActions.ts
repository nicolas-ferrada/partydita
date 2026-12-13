// What the host, or in a public room anyone seated in it, asks of the running awards: moving on,
// naming the award on screen so that a late or repeated tap never skips more than one; leaving the
// night's table; and the codes each may be refused with.
import type { AwardsPhaseViews } from './awardsView';
import type { Action } from './roomActions';

/**
 * Codes any of the awards' actions may be refused with, besides any action's
 * (`ACTION_ERROR_CODES`): `not_host`, only the host acts in the ceremony, and in a public room
 * (`RoomView.public`), which has none, anyone seated in it, but a bot. One who isn't seated in it,
 * as a host who became host while watching, gets the room's `spectator`.
 */
export const AWARDS_ERROR_CODES = ['not_host'] as const;

export type AwardsErrorCode = (typeof AWARDS_ERROR_CODES)[number];

/**
 * - `wrong_phase`: on the night's table.
 * - `stale`: not the award, or the title card, on screen. Too late: ignore it.
 * - `too_soon`: during the award's drumroll, before its winners show (`revealAt`).
 */
export const AWARDS_NEXT_ERROR_CODES = [
	...AWARDS_ERROR_CODES,
	'wrong_phase',
	'stale',
	'too_soon',
] as const;

export type AwardsNextErrorCode = (typeof AWARDS_NEXT_ERROR_CODES)[number];

/** `wrong_phase`: not on the night's table. */
export const AWARDS_FINISH_ERROR_CODES = [...AWARDS_ERROR_CODES, 'wrong_phase'] as const;

export type AwardsFinishErrorCode = (typeof AWARDS_FINISH_ERROR_CODES)[number];

/**
 * Moves on from what the view has on screen, in `intro` or `award`: the next award, or the night's
 * table after the last. It names the view's own index, -1 on the title card, so a tap meant for an
 * award already skipped is refused rather than skip the next.
 */
export function awardsNext(
	view: Pick<AwardsPhaseViews['intro' | 'award'], 'index'>,
): Action<AwardsNextErrorCode> {
	return { type: 'game.next', payload: { index: view.index }, errors: AWARDS_NEXT_ERROR_CODES };
}

/** The host leaves the night's table now, in `table`, and the room goes back to the lobby. */
export function awardsFinish(): Action<AwardsFinishErrorCode> {
	return { type: 'game.finish', payload: {}, errors: AWARDS_FINISH_ERROR_CODES };
}
