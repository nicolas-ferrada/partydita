// What the Impostor's player asks of the room, by kind, as its screen tells them apart, and what
// game-kit's asks say of one that didn't go through, a refusal in the game's own words.
import type { AskNote as KitAskNote } from '@partydita/game-kit';
import type { RefusalText } from './refusals';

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
export type AskNote = KitAskNote<AskKind, RefusalText>;
