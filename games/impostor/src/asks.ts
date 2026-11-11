// What the Impostor's player asks of the room, by kind, as its screen tells them apart, and what
// game-kit's asks say of one that didn't go through: a refusal in the game's own words, and nothing
// of a press its moment passed by.
import {
	createAsks,
	type Asks,
	type GameContext,
	type AskNote as KitAskNote,
} from '@partydita/game-kit';
import { refusalOf, type Refusal } from './refusals';

/** What an action asks for, as the screen tells them apart. */
export type AskKind =
	| 'ack'
	| 'clue'
	| 'mark'
	| 'ready'
	| 'vote'
	| 'guess'
	| 'skip'
	| 'startVote'
	| 'next'
	| 'finish'
	| 'end';

/**
 * What the screen says of the last action that didn't go through, of the kind it `ask`ed, on the step
 * it was sent on.
 */
export type AskNote = KitAskNote<AskKind, Refusal>;

/** The asks of the Impostor's screen, over its context's `act`. */
export function createImpostorAsks(act: GameContext['act']): Asks<AskKind, Refusal> {
	return createAsks<AskKind, Refusal>(act, refusalOf);
}
