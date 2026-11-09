// What the match's banner asks of the room, by kind, and what game-kit's asks say of one that didn't
// go through. The host's skip goes without the step, since the round it names guards it, so that one
// asked as the round's game moves to its next phase still lands; "End game" carries it. A round's
// actions are its game's own, sent by its own screen.
import { createAsks, type Asks, type GameContext } from '@partydita/game-kit';
import { QUIET_CODES, refusalOf, type Refusal } from './refusals';

/** What an action asks for: the host's skip of the round's game, or the end of the match. */
export type AskKind = 'skip' | 'end';

/** The banner's asks over the room's `act`, which keep the production client's quiet codes quiet. */
export function askShuffle(act: GameContext['act']): Asks<AskKind, Refusal> {
	return createAsks<AskKind, Refusal>(act, refusalOf, { quiet: QUIET_CODES });
}
