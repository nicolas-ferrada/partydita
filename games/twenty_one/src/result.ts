// What a hand's result says, read from its view as the production client reads it: how each seat's
// hand ended, who won at the player's table and with what total, or that everyone there went over,
// once every hand turned; and each seat's cards as they show, its first alone until then. The server
// decides every outcome, point and winner: this only reads what it sent, and a total is the hand's
// value, from the protocol.
import { namesList, type GameTranslate } from '@partydita/game-kit';
import {
	twentyOneHandValue,
	type TwentyOneCard,
	type TwentyOneHand,
	type TwentyOnePhaseViews,
	type TwentyOneSeatResult,
} from '@partydita/protocol';
import type { en } from './texts/en';

type ResultView = Pick<TwentyOnePhaseViews['result'], 'tables' | 'hands' | 'result'>;

/** What the table's top says of the hand's result. */
export type Verdict =
	/** The game's goal, for one who watches or sits alone at their table. */
	| { readonly kind: 'goal' }
	/** Before every hand turned: "Let's see the cards!". */
	| { readonly kind: 'flipping' }
	/** Who scored at the player's table: one won the hand, or several tied for it, with `total`. */
	| { readonly kind: 'won'; readonly ids: readonly string[]; readonly total: number }
	/** Everyone at the player's table went over. */
	| { readonly kind: 'allBust' };

const GOAL: Verdict = { kind: 'goal' };

/** A record's own value for `key`: never Object's, for an id such as `constructor`. */
const own = <Value>(record: Readonly<Record<string, Value>>, key: string): Value | undefined =>
	Object.prototype.hasOwnProperty.call(record, key) ? record[key] : undefined;

/** How `id`'s hand ended, and what it scored, as the server says; null for one it didn't deal in. */
export function seatResultOf(
	view: Pick<ResultView, 'result'>,
	id: string,
): TwentyOneSeatResult | null {
	return own(view.result.outcomes, id) ?? null;
}

/**
 * The verdict at `you`'s table: the goal for one who `watching` or sits alone; until the hand
 * `turned`, that the cards are about to show; then who scored there, in the table's order, with the
 * total of the first whose hand is still on it, or that everyone there went over. Where the view
 * says neither, as where its outcomes disagree with each other, it says the goal.
 */
export function verdictOf(
	view: ResultView,
	you: string,
	{ watching, turned }: { readonly watching: boolean; readonly turned: boolean },
): Verdict {
	const table = watching ? undefined : view.tables.find((ids) => ids.includes(you));
	if (table === undefined || table.length < 2) return GOAL;
	if (!turned) return { kind: 'flipping' };
	const scored = table.filter((id) => (seatResultOf(view, id)?.points ?? 0) > 0);
	if (scored.length > 0) {
		const hand = scored.map((id) => own(view.hands, id)).find((held) => held !== undefined);
		return hand === undefined
			? GOAL
			: { kind: 'won', ids: scored, total: twentyOneHandValue(hand.cards).total };
	}
	const ended = table.flatMap((id) => seatResultOf(view, id) ?? []);
	return ended.length > 0 && ended.every(({ outcome }) => outcome === 'bust')
		? { kind: 'allBust' }
		: GOAL;
}

/** The verdict in words, each one named by `nameOf`: one who left and the audience's seat too. */
export function sayVerdict(
	t: GameTranslate<typeof en>,
	nameOf: (id: string) => string,
	verdict: Verdict,
): string {
	switch (verdict.kind) {
		case 'goal':
			return t('table.goal');
		case 'flipping':
			return t('table.flipping');
		case 'allBust':
			return t('table.allBust');
		case 'won': {
			const names = namesList(verdict.ids.map(nameOf), t('and'));
			return t(verdict.ids.length === 1 ? 'table.wins' : 'table.tie', {
				names,
				total: verdict.total,
			});
		}
	}
}

/** A hand's cards as the table shows them: those face up, then how many lie face down. */
export interface Face {
	readonly cards: readonly TwentyOneCard[];
	readonly hidden: number;
}

/**
 * Someone else's `hand` as the table shows it: while it's played, its first card and the rest face
 * down, as the view has it; once it settled, the same until every hand `turned`, then every card.
 */
export function faceOf(hand: TwentyOneHand, turned: boolean): Face {
	if ('hidden' in hand) return { cards: hand.cards, hidden: hand.hidden };
	if (turned) return { cards: hand.cards, hidden: 0 };
	return { cards: hand.cards.slice(0, 1), hidden: Math.max(hand.cards.length - 1, 0) };
}
