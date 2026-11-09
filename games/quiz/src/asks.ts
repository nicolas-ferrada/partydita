// What Trivia's player asks of the room, by kind, as its screen tells them apart, how each goes, and
// what game-kit's asks say of one that didn't go through, a refusal in the game's own words. Every
// action carries the step on screen but the report, which its question's index guards and which the
// room takes in any phase, so that a reason picked as the reveal ends still lands.
import type { AskNote as KitAskNote, AskOptions } from '@partydita/game-kit';
import type { Refusal } from './refusals';

/** What an action asks for, as the screen tells them apart. */
export const ASK_KINDS = ['answer', 'report', 'finish', 'end'] as const;

export type AskKind = (typeof ASK_KINDS)[number];

/** How an action of `kind` goes. */
export function askOptionsOf(kind: AskKind): AskOptions {
	return { atStep: kind !== 'report' };
}

/**
 * What the screen says of the last action that didn't go through, of the kind it `ask`ed, on the step
 * it was sent on.
 */
export type AskNote = KitAskNote<AskKind, Refusal>;
