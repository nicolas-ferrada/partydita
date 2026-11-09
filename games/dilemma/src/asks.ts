// What Dilemma's player asks of the room, by kind, as its screen tells them apart, and what
// game-kit's asks say of one that didn't go through, a refusal in the game's own words.
import type { AskNote as KitAskNote } from '@partydita/game-kit';
import type { Refusal } from './refusals';

/** What an action asks for: a side of the dilemma, the host's way off the podium, or the game's end. */
export type AskKind = 'pick' | 'finish' | 'end';

/**
 * What the screen says of the last action that didn't go through, of the kind it `ask`ed, on the step
 * it was sent on.
 */
export type AskNote = KitAskNote<AskKind, Refusal>;
