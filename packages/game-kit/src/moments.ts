// A game's end-of-round moments, followed as its screen draws it: each round's asked of the strip
// once, as its result comes on this screen, never on a screen that comes in on it, nor again as the
// room opens again on it. What the screen shows after it, as the ranking, waits for it. The game says
// which moment each new screen brings, what it says, in its own words, and the stunts it plays.
import type { StripCues } from './context';
import type { StripStunt } from './stunts';

/**
 * A round's moment, as a game reads it: which round, whom the camera moves in on, by id, and the
 * stunts it plays at the table, if any.
 */
export interface Moment {
	readonly round: number;
	readonly focus: string;
	readonly stunts?: readonly StripStunt[];
}

/** What a moment says, in the game's words: a headline, and a line under it. */
export interface MomentWords {
	readonly title: string;
	readonly detail: string;
}

/**
 * Follows the game on screen for its moments: give it each `game` the screen draws, with its
 * phase's deadline, and it asks `strip` for the moment `between` finds as the game moves on, once a
 * round, in the words `say` gives. `hold` is told to hold back what the screen shows after the
 * moment as it's asked, and to let it go as the moment gives the screen back.
 */
export function followMoments<Game, Found extends Moment>(
	between: (before: Game | null, now: Game | null) => Found | null,
	strip: Pick<StripCues, 'moment'>,
	say: (moment: Found) => MomentWords,
	hold: (held: boolean) => void,
): (game: Game | null, deadline: number | null) => void {
	let before: Game | null = null;
	// The last round whose moment was asked for, so that none plays twice.
	let played = 0;
	// How many were asked for: only the latest lets go what's held.
	let asked = 0;
	return (game, deadline) => {
		const moment = between(before, game);
		before = game;
		if (!moment || moment.round <= played) return;
		played = moment.round;
		const ask = ++asked;
		hold(true);
		const shown = strip.moment({
			focus: moment.focus,
			...say(moment),
			until: deadline,
			...(moment.stunts?.length ? { stunts: moment.stunts } : {}),
		});
		void shown.then(() => {
			if (ask === asked) hold(false);
		});
	};
}
