// What the host asks of the room in the ceremony, by kind, as its screen tells them apart, and what
// game-kit's asks say of one that didn't go through. Every action carries the step on screen.
import { createAsks, type Asks, type GameContext } from '@partydita/game-kit';
import { QUIET_CODES, refusalOf, type Refusal } from './refusals';

/**
 * What an action asks for: the way on from what's on screen, the way back from the night's table to
 * the lobby, or the ceremony's end.
 */
export type AskKind = 'next' | 'finish' | 'end';

/** The screen's asks over the room's `act`, which keep the production client's quiet codes quiet. */
export function askAwards(act: GameContext['act']): Asks<AskKind, Refusal> {
	return createAsks<AskKind, Refusal>(act, refusalOf, { quiet: QUIET_CODES });
}
