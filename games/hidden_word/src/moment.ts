// The end-of-round moment Hidden Word asks for, once a word: as the word's result comes, the camera
// moves in on whoever got it, saying they guessed it or finished it, or where the balloon popped, on
// whoever's mistake popped it, saying so, in the production client's words, with the word under
// them. Its stunt plays on them meanwhile, where they sit at the table: the balloon bursts in the
// face of whoever popped it, scorching them and blowing them back off their pouf, and lifts whoever
// got the word up and back down. It plays as the result comes on this screen: never on a screen that
// comes in on it, nor again as the room opens again on it. What the result shows after it, the
// ranking, may wait for it. The player's points don't: they came in with each move, before the word
// ended.
import type { GameTranslate, Moment, MomentWords, StripStunt } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	type HiddenWordGame,
	type HiddenWordOutcome,
	type HiddenWordView,
} from '@partydita/protocol';
import { entered } from './news';
import type { en } from './texts/en';

/**
 * A word's moment: which word, how it ended, whom it's about, whoever got the word or whose mistake
 * popped the balloon, and the word itself.
 */
export interface WordMoment extends Moment {
	readonly outcome: HiddenWordOutcome;
	/** As shown, uppercase with its accents and separators. */
	readonly word: string;
}

/**
 * The stunts a word's `outcome` plays on `id`: scorched and blown back as the balloon pops in their
 * face, or floated up by it as they got the word. None for one who isn't sitting at the table: the
 * audience's seat, which no one sits in, or one who left.
 */
function stuntsOf(
	outcome: HiddenWordOutcome,
	id: string,
	{ players }: Pick<HiddenWordView, 'players'>,
): StripStunt[] {
	if (id === AUDIENCE_SEAT || !players.includes(id)) return [];
	const ids = [id];
	// Blown back first, so that the face is the scorch's, wide-eyed and then dazed, over its tumble.
	return outcome === 'popped'
		? [
				{ stunt: 'blownBack', ids },
				{ stunt: 'scorched', ids },
			]
		: [{ stunt: 'floated', ids }];
}

/**
 * The moment that `now` brings, coming after `before`: the word's result, as it comes, with its
 * stunts. None after nothing, as a first screen may come mid-phase.
 */
export function wordMomentBetween(
	before: HiddenWordGame | null,
	now: HiddenWordGame | null,
): WordMoment | null {
	if (!before || now?.phase !== 'word_result' || !entered(before, now)) return null;
	const { outcome, by, word } = now.view.result;
	const focus = outcome === 'popped' ? (now.view.last?.by ?? null) : by;
	if (focus === null) return null;
	return {
		round: now.view.round,
		outcome,
		focus,
		word,
		stunts: stuntsOf(outcome, focus, now.view),
	};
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
