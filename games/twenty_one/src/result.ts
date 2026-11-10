// What a hand's result says, read from its view as the production client reads it: how each seat's
// hand ended, who won at the player's table and with what total, or that everyone there went over,
// once every hand turned; each seat's cards as the table shows them, its first alone until then, the
// player's own too in streamer mode; and what each row says under a name. The server decides every
// outcome, point and winner: this only reads what it sent, and a total is the hand's value, from the
// protocol.
import { namesList, type GameTranslate, type KitTranslate } from '@partydita/game-kit';
import {
	twentyOneHandValue,
	type TwentyOneHand,
	type TwentyOnePhaseViews,
	type TwentyOneSeatResult,
} from '@partydita/protocol';
import { stateOf, type ShownCards } from './mine';
import type { en } from './texts/en';

type ResultView = Pick<TwentyOnePhaseViews['result'], 'players' | 'hands' | 'result'>;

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
 * The verdict at the player's table, whose `seats` are the player and their rivals still dealt in,
 * as its rows show them; none for one who watches. Alone, the game's goal; until the hand `turned`,
 * that the cards are about to show; then who scored there, in the room's order, with the first one's
 * total, or that everyone there went over. Where the view says neither, as where its outcomes
 * disagree with each other, the goal.
 */
export function verdictOf(view: ResultView, seats: readonly string[], turned: boolean): Verdict {
	if (seats.length < 2) return GOAL;
	if (!turned) return { kind: 'flipping' };
	const scored = view.players.filter(
		(id) => seats.includes(id) && (seatResultOf(view, id)?.points ?? 0) > 0,
	);
	const first = scored[0] === undefined ? undefined : own(view.hands, scored[0]);
	if (first !== undefined) {
		return { kind: 'won', ids: scored, total: twentyOneHandValue(first.cards).total };
	}
	const ended = seats.flatMap((id) => seatResultOf(view, id) ?? []);
	return scored.length === 0 && ended.length > 0 && ended.every(({ outcome }) => outcome === 'bust')
		? { kind: 'allBust' }
		: GOAL;
}

/** The verdict in words, each one named by `nameOf`: the audience's seat too. */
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

/**
 * Someone else's `hand` as the table shows it: while it's played, its first card and the rest face
 * down, as the view has it; once it settled, the same until every hand `turned`, then every card.
 */
export function faceOf(hand: TwentyOneHand, turned: boolean): ShownCards {
	const { cards, done } = hand;
	if ('hidden' in hand) return { cards, hidden: hand.hidden, done };
	if (turned) return { cards, hidden: 0, done };
	return { cards: cards.slice(0, 1), hidden: Math.max(cards.length - 1, 0), done };
}

/**
 * The player `you`'s hand as their screen shows it in streamer mode until every hand turned, or
 * null where they weren't dealt into it: as the table shows anyone's, its first card and the rest
 * face down, since the rest, and whether it went over or made 21, is the secret card's alone. Never Object's own keys,
 * for an id as `constructor`.
 */
export function streamedHandOf(
	view: { readonly hands: Readonly<Record<string, TwentyOneHand>> },
	you: string,
): ShownCards | null {
	if (!Object.prototype.hasOwnProperty.call(view.hands, you)) return null;
	const hand = view.hands[you];
	return hand === undefined ? null : faceOf(hand, false);
}

/** What a row says under a seat's name, and how it's lit. */
export interface RowStatus {
	readonly text: string;
	/** In mint where the hand scored, in coral where it didn't, once every hand turned; else muted. */
	readonly tone: 'scored' | 'missed' | null;
}

/**
 * What a row says of a seat's hand, its `face` as the table shows it: once every hand turned, how it
 * ended, as the server's `result` says, with the points it scored; until then, how it stands, while
 * it's `playing` or not.
 */
export function rowStatusOf(
	t: GameTranslate<typeof en>,
	kit: KitTranslate,
	face: ShownCards,
	result: TwentyOneSeatResult | null,
	playing: boolean,
): RowStatus {
	if (result === null) return { text: t(`state.${stateOf(face, playing)}`), tone: null };
	const said = t(`outcome.${result.outcome}`);
	return result.points > 0
		? { text: `${said} ${kit('kit.gained', { points: result.points })}`, tone: 'scored' }
		: { text: said, tone: 'missed' };
}
