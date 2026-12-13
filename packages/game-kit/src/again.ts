// "Play again" on a game's end: the app's way to ask the room for the same game again, as a game's
// frame tells game-kit's pieces under it where the room would take it; who sees it, as who sees the
// way back to the lobby; and what a refusal says, in the lobby's words for why the room didn't
// start a game, and nothing where the press only came too late, as after the podium ended.
import type { ActionOutcome } from '@partydita/core';
import { getContext, setContext } from 'svelte';
import { isLate } from './asks';
import { refusalOf, type LobbyRefusal } from './lobbyRequests';
import { leadSeated } from './reading';

/** Asks the room for the same game again, and settles with how it went, never with a rejection. */
export type AskAgain = () => Promise<ActionOutcome>;

const AGAIN = Symbol('the room’s “Play again”');

const NONE = (): AskAgain | undefined => undefined;

/**
 * Tells every piece drawn under the calling component the app's "Play again", as `again` says now
 * and on every change: undefined where the room wouldn't take it.
 */
export function tellAgain(again: () => AskAgain | undefined): void {
	setContext(AGAIN, again);
}

/** The app's "Play again", as a frame over the calling piece tells: none under none. */
export function againUnder(): () => AskAgain | undefined {
	return getContext<(() => AskAgain | undefined) | undefined>(AGAIN) ?? NONE;
}

/** What decides whether a game's end shows "Play again". */
export interface AgainSeen {
	/** The app offers it, where the room would take it from this game's end. */
	readonly offered: boolean;
	/** The player leads the room's flow (`GameSnapshot.mayLead`). */
	readonly leading: boolean;
	/** The player only watches the game. */
	readonly watching: boolean;
	/** The game ended for too few players, as nobody would play it again. */
	readonly early: boolean;
}

/**
 * Whether the game's end shows "Play again": where the app offers it, to whoever may move the game
 * on past its end, as its way back to the lobby (`leadSeated`): the host, and in a public room
 * anyone seated in it, never one who only watches, nor the audience. Never after a game that ended
 * for too few players.
 */
export function showsAgain({ offered, leading, watching, early }: AgainSeen): boolean {
	return offered && !early && leadSeated({ leading, watching });
}

/** What the game's end says of a "Play again" that didn't go through, until the next press. */
export type AgainNote =
	/** The room refused it, and why, in the lobby's words. */
	| { readonly kind: 'refused'; readonly text: LobbyRefusal }
	/** No answer: the room may have done it or not. Its `retry` sends it again with the same id. */
	| { readonly kind: 'unanswered'; readonly retry: () => Promise<ActionOutcome> };

/**
 * What a "Play again" that went as `outcome` says: nothing once it went through, since the game
 * starts again, nor where it came too late, the podium over or moved on (`isLate`, and `no_game`,
 * the game gone), since the room goes back to its lobby by itself; and otherwise why it was refused,
 * as the lobby says it of a start, or that it got no answer.
 */
export function againNote(outcome: ActionOutcome): AgainNote | undefined {
	if (outcome.ok) return undefined;
	if (outcome.why !== 'refused') return { kind: 'unanswered', retry: outcome.retry };
	if (isLate(outcome.code) || outcome.code === 'no_game') return undefined;
	return { kind: 'refused', text: refusalOf(outcome.code) };
}
