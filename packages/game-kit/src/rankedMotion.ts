// How far a ranked list has played the change it shows: its rows where they stood before until it
// starts, then where they're headed, while their points count. A list that stays on screen through
// more than one change, as 21's standings from a hand played to its result, plays each new one from
// the start. With less motion, every change shows at once.
import { COUNT_MS } from './motion';

/** The change a list started playing, and how long its points have counted since, in ms. */
export interface RankedPlayed {
	readonly change: unknown;
	readonly elapsed: number;
}

/** What a ranked list draws of a change: whether its rows went where they're headed, and the count. */
export interface RankedMotion {
	readonly moved: boolean;
	/** How long the points have counted, in ms: `COUNT_MS` once they reached the new totals. */
	readonly elapsed: number;
}

/**
 * What the list draws of `change`, where it last started playing `played`, or none yet: where the
 * rows stood before, until it starts playing this very change.
 */
export function rankedMotionOf(
	change: unknown,
	played: RankedPlayed | null,
	still: boolean,
): RankedMotion {
	if (still) return { moved: true, elapsed: COUNT_MS };
	if (played === null || !Object.is(played.change, change)) return { moved: false, elapsed: 0 };
	return { moved: true, elapsed: played.elapsed };
}
