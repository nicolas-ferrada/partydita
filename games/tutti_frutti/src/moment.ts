// The end-of-round moment Tutti Frutti asks for: as the round's result comes, the camera moves in on
// the round's top scorer at the table, the first in the room's order where several tie, and the
// words say they won the round, over how the writing closed, the result's own line: who called
// STOP!, or that time ran out. A round nobody at the table won has none. It plays once a round, as
// the result comes on this screen: never on a screen that comes in mid-phase, nor again as the room
// opens again on the same phase. What the result shows after it, the ranking, waits for it.
import type { GameTranslate, StripCues } from '@partydita/game-kit';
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

/** A round's moment: which round, who won it, and how its writing closed. */
export interface RoundMoment extends Closed {
	readonly round: number;
	readonly winner: string;
}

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
	return { round: now.view.round, winner, closedBy: result.closedBy, bastaBy: result.bastaBy };
}

/** What a moment says, in the game's words. */
export interface MomentWords {
	readonly title: string;
	readonly detail: string;
}

/** What `moment` says: who won the round, over how its writing closed. */
export function momentWords(
	t: GameTranslate<typeof en>,
	nameOf: (id: string) => string,
	moment: RoundMoment,
): MomentWords {
	return {
		title: t('result.won', { name: nameOf(moment.winner) }),
		detail: closedText(t, nameOf, moment),
	};
}

/**
 * Follows the game on screen for its moments: give it each `game` the screen draws, with its
 * phase's deadline, and it asks `strip` for each round's moment once, as it comes, in the words
 * `say` gives. `hold` is told to hold back what the screen shows after the moment as it's asked, and
 * to let it go as the moment gives the screen back.
 */
export function followMoments(
	strip: Pick<StripCues, 'moment'>,
	say: (moment: RoundMoment) => MomentWords,
	hold: (held: boolean) => void,
): (game: TuttiFruttiGame | null, deadline: number | null) => void {
	let before: TuttiFruttiGame | null = null;
	// The last round whose moment was asked for, so that none plays twice.
	let played = 0;
	// How many were asked for: only the latest lets go what's held.
	let asked = 0;
	return (game, deadline) => {
		const moment = roundMomentBetween(before, game);
		before = game;
		if (!moment || moment.round <= played) return;
		played = moment.round;
		const ask = ++asked;
		hold(true);
		const shown = strip.moment({ focus: moment.winner, ...say(moment), until: deadline });
		void shown.then(() => {
			if (ask === asked) hold(false);
		});
	};
}
