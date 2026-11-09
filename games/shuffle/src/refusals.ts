// Why the room didn't take one of the match's own actions, the host's skip, "End game" or the
// podium's way back to the lobby, as the player reads it, from its code: game-kit's words for those every game says alike. Of one that came too
// late, game-kit's asks say nothing: the screen has moved on. Nor of the production client's quiet
// ones, which the screen already shows. Any other went wrong, and says its code, as the production
// client does.
import {
	gameRefusalOf,
	sayGameRefusal,
	type GameRefusal,
	type KitTranslate,
} from '@partydita/game-kit';

/** A refusal as the screen keeps it: the Zapping has no words of its own for one. */
export type Refusal = GameRefusal<never>;

/**
 * The codes the production client says nothing of, since the screen already shows why: the round
 * moved on, the phase has nothing to skip, or the podium is over.
 */
export const QUIET_CODES = ['too_late', 'wrong_phase'] as const;

/** The refusal of a code: those every game says alike, and any other, as unexpected. */
export function refusalOf(code: string): Refusal {
	return gameRefusalOf<never>({}, code);
}

/** A refusal as the player reads it. */
export function sayRefusal(kit: KitTranslate, refusal: Refusal): string {
	return sayGameRefusal(kit, refusal, (text) => text);
}
