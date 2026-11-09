// What 21's player asks of the room, by kind, as its screen tells them apart, and what game-kit's asks
// say of one that didn't go through, a refusal in the game's own words. Every action carries the
// step on screen: none has to cross a phase, and a hit that would has missed its hand.
import {
	createAsks,
	type AskNote as KitAskNote,
	type Asks,
	type GameContext,
} from '@partydita/game-kit';
import { QUIET_CODES, refusalOf, type Refusal } from './refusals';

/**
 * What an action asks for: a hit or a stand, one kind, since the hand waits on one of them at a time;
 * the host's way off the podium; or the game's end.
 */
export type AskKind = 'decide' | 'finish' | 'end';

/**
 * What the screen says of the last action that didn't go through, of the kind it `ask`ed, on the step
 * it was sent on.
 */
export type AskNote = KitAskNote<AskKind, Refusal>;

/** The screen's asks over the room's `act`, which keep the production client's quiet codes quiet. */
export function askTwentyOne(act: GameContext['act']): Asks<AskKind, Refusal> {
	return createAsks<AskKind, Refusal>(act, refusalOf, { quiet: QUIET_CODES });
}
