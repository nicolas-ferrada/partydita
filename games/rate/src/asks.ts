// What Rate's player asks of the room, by kind, as its screen tells them apart, and what game-kit's
// asks say of one that didn't go through: a refusal in the game's own words, and nothing of one that
// came too late or in another phase. Every one carries the step the player acted on.
import { createAsks, type Asks, type GameContext } from '@partydita/game-kit';
import { QUIET_CODES, refusalOf, type Refusal } from './refusals';

/** What an action asks for, as the screen tells them apart. */
export type AskKind = 'end' | 'write' | 'idea' | 'guess' | 'ready' | 'finish';

/** The asks of Rate's screen, over its context's `act`. */
export function createRateAsks(act: GameContext['act']): Asks<AskKind, Refusal> {
	return createAsks<AskKind, Refusal>(act, refusalOf, { quiet: QUIET_CODES });
}
