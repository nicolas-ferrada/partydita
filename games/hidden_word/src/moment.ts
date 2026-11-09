// The end-of-round moment Hidden Word asks for, once a word: as the word's result comes, the camera
// moves in on whoever got it, saying they guessed it or finished it, or where the balloon popped, on
// whoever's mistake popped it, saying so, in the production client's words, with the word under
// them. It plays as the result comes on this screen: never on a screen that comes in on it, nor
// again as the room opens again on it. What the result shows after it, the ranking, may wait for
// it. The player's points don't: they came in with each move, before the word ended.
import type { GameTranslate, StripCues } from '@partydita/game-kit';
import type { HiddenWordGame, HiddenWordOutcome } from '@partydita/protocol';
import { entered } from './news';
import type { en } from './texts/en';

/** A word's moment: which word, how it ended, whom it's about, and the word itself. */
export interface WordMoment {
	readonly round: number;
	readonly outcome: HiddenWordOutcome;
	/** Whoever got the word, or whose mistake popped the balloon. */
	readonly focus: string;
	/** As shown, uppercase with its accents and separators. */
	readonly word: string;
}

/**
 * The moment that `now` brings, coming after `before`: the word's result, as it comes. None after
 * nothing, as a first screen may come mid-phase.
 */
export function wordMomentBetween(
	before: HiddenWordGame | null,
	now: HiddenWordGame | null,
): WordMoment | null {
	if (!before || now?.phase !== 'word_result' || !entered(before, now)) return null;
	const { outcome, by, word } = now.view.result;
	const focus = outcome === 'popped' ? (now.view.last?.by ?? null) : by;
	if (focus === null) return null;
	return { round: now.view.round, outcome, focus, word };
}

/** What a moment says, in the game's words. */
export interface MomentWords {
	readonly title: string;
	readonly detail: string;
}

/** What `moment` says: who got the word, or that the balloon popped, over the word. */
export function momentWords(
	t: GameTranslate<typeof en>,
	nameOf: (id: string) => string,
	{ outcome, focus, word }: WordMoment,
): MomentWords {
	const title =
		outcome === 'popped'
			? t('result.popped')
			: t(outcome === 'guessed' ? 'result.guessed' : 'result.completed', { name: nameOf(focus) });
	return { title, detail: word };
}

/**
 * Follows the game on screen for its moments: give it each `game` the screen draws, with its
 * phase's deadline, and it asks `strip` for each word's moment once, as it comes, in the words
 * `say` gives. `hold` is told to hold back what the screen shows after the moment as it's asked,
 * and to let it go as the moment gives the screen back.
 */
export function followMoments(
	strip: Pick<StripCues, 'moment'>,
	say: (moment: WordMoment) => MomentWords,
	hold: (held: boolean) => void,
): (game: HiddenWordGame | null, deadline: number | null) => void {
	let before: HiddenWordGame | null = null;
	// The last word whose moment was asked for, so that none plays twice.
	let played = 0;
	// How many were asked for: only the latest lets go what's held.
	let asked = 0;
	return (game, deadline) => {
		const moment = wordMomentBetween(before, game);
		before = game;
		if (!moment || moment.round <= played) return;
		played = moment.round;
		const ask = ++asked;
		hold(true);
		const shown = strip.moment({ focus: moment.focus, ...say(moment), until: deadline });
		void shown.then(() => {
			if (ask === asked) hold(false);
		});
	};
}
