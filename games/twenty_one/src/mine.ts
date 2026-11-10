// The player's own hand, as their screen shows it, as the production client's: their cards from
// their own view of the hand on screen, which only they get, or until it comes, as the table shows
// them, the first card and backs; done as their own view says, a 21 or a bust the table doesn't
// show, or as the table does, a stand; the state a hand reads, from its cards' value, shown and
// never decided; and the hit or stand a press sends, one at a time, which in the audience votes.
import {
	isTwoCardTwentyOne,
	TWENTY_ONE_BEST,
	twentyOneHandValue,
	twentyOneHit,
	twentyOneStand,
	type Action,
	type TwentyOneCard,
	type TwentyOneGame,
} from '@partydita/protocol';
import type { OwnHand } from './screen';

/** A hand as a screen draws it. */
export interface ShownCards {
	/** Those face up, in the order they came. */
	readonly cards: readonly TwentyOneCard[];
	/** How many lie face down after them. */
	readonly hidden: number;
	/** It stood, reached 21 or went over, as far as this screen knows. */
	readonly done: boolean;
}

/** A hand being played or settled: every phase but the podium. */
type Hand = Exclude<TwentyOneGame, { readonly phase: 'game_over' }>;

/** Whether `id` was dealt into the hand: never Object's own keys, for an id as `constructor`. */
const dealt = (game: Hand, id: string): boolean =>
	Object.prototype.hasOwnProperty.call(game.view.hands, id);

/**
 * The player `you`'s hand on screen, or null where they weren't dealt into it. While it's played,
 * their cards come from their `own` view of it only; once it settled, every card is the table's.
 */
export function mineOf(game: Hand, own: OwnHand | null, you: string): ShownCards | null {
	if (!dealt(game, you)) return null;
	if (game.phase === 'result') {
		const settled = game.view.hands[you];
		return settled === undefined ? null : { cards: settled.cards, hidden: 0, done: true };
	}
	const table = game.view.hands[you];
	if (table === undefined) return null;
	if (own === null) return { cards: table.cards, hidden: table.hidden, done: table.done };
	return { cards: own.cards, hidden: 0, done: own.done || table.done };
}

/** Whether the hand still waits on the player: it's played, they were dealt in, and they're not done. */
export function openOf(game: Hand, mine: ShownCards | null): boolean {
	return game.phase === 'play' && mine !== null && !mine.done;
}

/** What a hand reads, by its state's text. */
export type HandState = 'thinking' | 'stood' | 'bust' | 'twentyOne' | 'natural';

/**
 * What a hand reads while it's `playing` or once it isn't, as the production client says it: with
 * every card face up, a 21 on the deal, over 21, or a 21; else, or with cards face down, which tell
 * only whether it stood by choice, thinking or stood. Every hand stood once it isn't played.
 */
export function stateOf({ cards, hidden, done }: ShownCards, playing: boolean): HandState {
	if (hidden === 0) {
		if (isTwoCardTwentyOne(cards)) return 'natural';
		const { total } = twentyOneHandValue(cards);
		if (total > TWENTY_ONE_BEST) return 'bust';
		if (total === TWENTY_ONE_BEST) return 'twentyOne';
	}
	return done || !playing ? 'stood' : 'thinking';
}

/** What the player decides: one more card, or no more. */
export type Decision = 'hit' | 'stand';

/**
 * What a press of `decision` sends, for the hand in `view`: one card, or the stand, while the hand
 * is `open`; nothing while one is on its way (`deciding`), so that one press is one card. In the
 * audience, where a press is a vote on the seat's decision, nothing for the one already shown as
 * theirs (`voted`): only the other changes it.
 */
export function decisionOf(
	view: { readonly hand: number },
	decision: Decision,
	{
		open,
		deciding,
		voted = null,
	}: { readonly open: boolean; readonly deciding: boolean; readonly voted?: Decision | null },
): Action<string> | null {
	if (!open || deciding || voted === decision) return null;
	return decision === 'hit' ? twentyOneHit(view) : twentyOneStand(view);
}
