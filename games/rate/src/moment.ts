// The end-of-round moment Rate asks for, once a round: as the round's result comes, the camera moves
// in on the author of the round's clearest clue, the first of the result's clearest buts whose
// author is at the table, and the words are the production client's for it, "The clearest clue",
// with the but in quotes and its author under them. A round with no clear but whose author is at the
// table has none. It plays as the result comes on this screen: never on a screen that comes in on
// it, nor again as the room opens again on it. What the result shows after it, the ranking, waits
// for it. The player's points don't: they came in with each reveal.
import type { GameTranslate, Moment, MomentWords } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type RateGame } from '@partydita/protocol';
import { entered } from './news';
import { highlightsOf } from './result';
import type { en } from './texts/en';

/** A round's moment: which round, the clearest clue's author (`focus`), and the but itself. */
export interface ClueMoment extends Moment {
	readonly text: string;
}

/**
 * The moment that `now` brings, coming after `before`: the round's result, as it comes. None after
 * nothing, as a first screen may come mid-phase, nor for a round with no clear but whose author is
 * at the table.
 */
export function roundMomentBetween(
	before: RateGame | null,
	now: RateGame | null,
): ClueMoment | null {
	if (!before || now?.phase !== 'round_result' || !entered(before, now)) return null;
	const { view } = now;
	const clue = highlightsOf(view, view.result).find(
		({ kind, but }) =>
			kind === 'clear' && but.by !== AUDIENCE_SEAT && view.players.includes(but.by),
	);
	return clue === undefined ? null : { round: view.round, focus: clue.but.by, text: clue.but.text };
}

/** What `moment` says: that it's the clearest clue, over the but in quotes and its author. */
export function momentWords(
	t: GameTranslate<typeof en>,
	nameOf: (id: string) => string,
	{ focus, text }: ClueMoment,
): MomentWords {
	return { title: t('result.clear'), detail: t('result.quote', { text, name: nameOf(focus) }) };
}
