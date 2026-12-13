// "Next" under the title card and each award, as the production client's, for whoever leads the
// room's flow, its host, or in a public room anyone seated in it: only one who's seated in the
// ceremony has it, since the room refuses it from one who watches. It names what's on screen, so
// that a late or repeated press never skips more than one, and through an award's drumroll it
// waits, since the room takes it only once the view reveals the award's winners.
import { leadSeated } from '@partydita/game-kit';
import { awardsNext, type Action, type AwardsGame } from '@partydita/protocol';
import type { Screen } from './screen';

/** "Next" as the screen shows it: not at all, waiting within reach, or ready to press. */
export type NextLook = 'none' | 'waiting' | 'ready';

/** "Next" on `screen`, for `game`, with the server's clock at `now`, or null before it's known. */
export function nextOf(
	game: AwardsGame | null,
	screen: Pick<Screen, 'leading' | 'watching'>,
	now: number | null,
): NextLook {
	if (game === null || game.phase === 'table' || !leadSeated(screen)) return 'none';
	return game.phase === 'award' && (now === null || now < game.view.revealAt) ? 'waiting' : 'ready';
}

/** What "Next" sends from `game`: the title card's index, or the award's; nothing from the table. */
export function nextAction(game: AwardsGame): Action<string> | null {
	return game.phase === 'table' ? null : awardsNext(game.view);
}
