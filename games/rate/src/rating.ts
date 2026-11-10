// What the rating shows the player under the but on screen, and the guess it shows as theirs. The
// numbers they may guess, the range the API documents; or, on their own but, its panel; or, to one
// who watches or has no number this round, that they play from the next; or, on a stream page,
// which has none of their view, "Hidden on stream" over all of it. Their own view of the but comes
// right after the view that put it on screen, so until it does, neither the panel nor the numbers
// show: the last but's could tell them wrong. The guess shows at once as it's tapped, then
// as the room holds it (game-kit's shown choice). Someone in the audience, whose seat never wrote a
// but and has no number, gets the numbers once the view seats it, and their tap stays theirs, since
// no private view says it.
import { shownChoice, type AskNote, type ChoiceTap } from '@partydita/game-kit';
import { RATE_GUESS, type RateView } from '@partydita/protocol';
import type { AskKind } from './asks';
import type { Refusal } from './refusals';
import type { OwnRating, Screen } from './screen';

/** Every number a guess may be, in order. */
export const GUESSES: readonly number[] = Array.from(
	{ length: RATE_GUESS.max - RATE_GUESS.min + 1 },
	(_, i) => RATE_GUESS.min + i,
);

/**
 * What shows under the but: the numbers to guess, the player's own but's panel, that they play
 * from the next round, "Hidden on stream" over whichever of them would show, or nothing while their
 * view of the but on screen is on its way.
 */
export type RatingPart = 'guess' | 'own' | 'watching' | 'hidden' | 'waiting';

export function ratingPartOf(
	screen: Pick<Screen, 'watching' | 'onStream' | 'inAudience' | 'number' | 'rating'>,
): RatingPart {
	if (screen.watching) return 'watching';
	// Whether the but is theirs, their number and their guess are all their own view's.
	if (screen.onStream) return 'hidden';
	if (screen.inAudience) return 'guess';
	if (screen.number === null) return 'watching';
	if (screen.rating === null) return 'waiting';
	return screen.rating.own ? 'own' : 'guess';
}

/** The but a guess is for, as one tells it from the next: the round's, at its index. */
const butOf = (view: Pick<RateView, 'round' | 'index'>): string => `${view.round}:${view.index}`;

/** The player's tap on `value`, for the but on screen, with their private view as it came. */
export function guessTap(
	view: Pick<RateView, 'round' | 'index'>,
	value: number,
	heard: unknown,
): ChoiceTap<number> {
	return { choice: value, question: butOf(view), heard };
}

/**
 * The guess the numbers show as the player's: their last tap while it's on its way, and the one the
 * room holds once it was refused or got no answer, their view of the but came again, or the but is
 * another. In the audience, where no view says it, the tap stays until it went nowhere or the but is
 * another.
 */
export function shownGuess(
	tap: ChoiceTap<number> | null,
	now: {
		readonly view: Pick<RateView, 'round' | 'index'>;
		/** The player's private view now. */
		readonly heard: unknown;
		/** What the room said of the player's last action that didn't go through. */
		readonly said: AskNote<AskKind, Refusal> | undefined;
		/** Their guess of the but on screen, as the room holds it. */
		readonly rating: OwnRating | null;
		/** The player is in the audience. False where left out. */
		readonly audience?: boolean;
	},
): number | null {
	return shownChoice(tap, {
		question: butOf(now.view),
		heard: now.heard,
		failed: now.said?.ask === 'guess',
		server: now.rating?.guess ?? null,
		audience: now.audience === true,
	});
}
