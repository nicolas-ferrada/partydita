// Why the room didn't take one of the host's actions in the ceremony, as they read it, from its code:
// game-kit's words for those every game says alike, since the awards have none of their own. Of one
// that came too late, game-kit's asks say nothing: the screen has moved on. Nor of the production
// client's quiet ones, which the screen already shows. Any other went wrong, and says its code, as
// the production client does.
import {
	gameRefusalOf,
	sayGameRefusal,
	type GameRefusal,
	type KitTranslate,
} from '@partydita/game-kit';

/** A refusal as the screen keeps it: the awards say none in words of their own. */
export type Refusal = GameRefusal<never>;

/**
 * The codes the production client says nothing of, since the screen already shows why: the
 * ceremony moved on, the award's winners aren't out yet, or the night's table came.
 */
export const QUIET_CODES = ['too_late', 'too_soon', 'wrong_phase'] as const;

/**
 * The refusal of a code. Any code but those every game says alike, as one this app doesn't know, is
 * unexpected.
 */
export function refusalOf(code: string): Refusal {
	return gameRefusalOf<never>({}, code);
}

/** A refusal as the player reads it. */
export function sayRefusal(kit: KitTranslate, refusal: Refusal): string {
	return sayGameRefusal(kit, refusal, (text) => text);
}
