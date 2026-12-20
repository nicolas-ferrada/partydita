// What Garabato en cadena's player asks of the room, by kind, as its screen tells them apart, and
// what game-kit's asks say of one that didn't go through: a refusal in the game's own words, and
// nothing of a press its moment passed by.
import {
	createAsks,
	type Asks,
	type AskNote as KitAskNote,
	type GameContext,
} from '@partydita/game-kit';
import { refusalOf, type Refusal } from './refusals';

/**
 * What an action asks for: the work delivered, another idea, the reveal's next step, a "me encanta",
 * a drawing's report or the host's hiding of one, the podium's way back to the lobby, or the game's
 * end.
 */
export type AskKind = 'done' | 'idea' | 'next' | 'like' | 'report' | 'hide' | 'finish' | 'end';

/** What the screen says of the last action that didn't go through. */
export type AskNote = KitAskNote<AskKind, Refusal>;

/** The asks of the game's screen, over its context's `act`. */
export function createDoodleAsks(act: GameContext['act']): Asks<AskKind, Refusal> {
	return createAsks<AskKind, Refusal>(act, refusalOf);
}
