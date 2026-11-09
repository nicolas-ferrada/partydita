// The end-of-round moment Tutti Frutti asks for: as the round's result comes, the camera moves in on
// the round's top scorer at the table, the first in the room's order where several tie, and the
// words say they won the round, over how the writing closed, the result's own line: who called
// STOP!, or that time ran out. A round nobody at the table won has none. It plays once a round, as
// the result comes on this screen: never on a screen that comes in mid-phase, nor again as the room
// opens again on the same phase. What the result shows after it, the ranking, waits for it.
import type { GameTranslate, Moment, MomentWords } from '@partydita/game-kit';
import type { TuttiFruttiGame, TuttiFruttiRoundResult } from '@partydita/protocol';
import { bestAtTable } from './best';
import type { en } from './texts/en';

type Closed = Pick<TuttiFruttiRoundResult, 'closedBy' | 'bastaBy'>;

/** How the round's writing closed, in a sentence: who called STOP!, or that time ran out. */
export function closedText(
	t: GameTranslate<typeof en>,
	nameOf: (id: string) => string,
	{ closedBy, bastaBy }: Closed,
): string {
	return closedBy === 'basta' && bastaBy !== null
		? t('result.basta', { name: nameOf(bastaBy) })
		: t('result.time');
}

/** A round's moment: which round, who won it (`focus`), and how its writing closed. */
export type RoundMoment = Moment & Closed;

/**
 * The moment that `now` brings, coming after `before`: the round's result, as it comes. None after
 * nothing, as a first screen may come mid-phase, nor for a round nobody at the table won.
 */
export function roundMomentBetween(
	before: TuttiFruttiGame | null,
	now: TuttiFruttiGame | null,
): RoundMoment | null {
	if (!before || now?.phase !== 'round_result') return null;
	if (before.phase === 'round_result' && before.view.round === now.view.round) return null;
	const { result } = now.view;
	const winner = bestAtTable(now.view.players, result)[0];
	if (winner === undefined) return null;
	return {
		round: now.view.round,
		focus: winner,
		closedBy: result.closedBy,
		bastaBy: result.bastaBy,
	};
}

/** What `moment` says: who won the round, over how its writing closed. */
export function momentWords(
	t: GameTranslate<typeof en>,
	nameOf: (id: string) => string,
	moment: RoundMoment,
): MomentWords {
	return {
		title: t('result.won', { name: nameOf(moment.focus) }),
		detail: closedText(t, nameOf, moment),
	};
}
