// What Tutti Frutti's player asks of the room, by kind, as its screen tells them apart, and what
// game-kit's asks say of one that didn't go through: a refusal in the game's own words, and nothing
// of a press its moment passed by, as a late objection, Ready or category.
import {
	createAsks,
	type Asks,
	type GameContext,
	type AskNote as KitAskNote,
} from '@partydita/game-kit';
import { refusalOf, type Refusal } from './refusals';

/** What an action asks for, as the screen tells them apart. */
export type AskKind = 'end' | 'category' | 'basta' | 'objection' | 'ready' | 'finish';

/**
 * What the screen says of the last action that didn't go through, of the kind it `ask`ed, on the step
 * it was sent on.
 */
export type AskNote = KitAskNote<AskKind, Refusal>;

/** The asks of Tutti Frutti's screen, over its context's `act`. */
export function createTuttiFruttiAsks(act: GameContext['act']): Asks<AskKind, Refusal> {
	return createAsks<AskKind, Refusal>(act, refusalOf);
}
