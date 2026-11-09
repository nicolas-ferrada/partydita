// How Dilemma lays out in the game's own place, never the window's, which the strip shares, as the
// production client lays its screen out in its own box: the two options side by side where the
// place is wide enough, or much wider than tall, as a phone turned sideways, and one over the other
// elsewhere; low, where its question and the player's line take less, so that the options get more;
// and tight, where the header goes in one row and the question and the lines under the options go,
// so that the options keep the height.

/**
 * From this wide, in CSS pixels, the options sit side by side. The production client's 680, lowered
 * so that a computer's 1280×720 screen, where the game's centered place is about 650 px wide, goes
 * side by side as the production client did there; a phone held upright stays under it.
 */
export const SIDE_BY_SIDE_FROM = 600;

/** How much wider than tall a place puts its options side by side, however narrow. */
const SIDE_BY_SIDE_RATIO = 2;

/** Under this, in CSS pixels, the place is low: the production client's low screen. */
export const LOW_UNDER = 480;

/** Under this, in CSS pixels, the place is tight: the production client's tight screen. */
export const TIGHT_UNDER = 360;

export interface DuelLayout {
	/** The options side by side, the first on the left; otherwise the first over the second. */
	readonly sideBySide: boolean;
	/** A smaller question and player's line. */
	readonly low: boolean;
	/** The header in one row, and no question, no help and no "next" line. */
	readonly tight: boolean;
}

/** The layout of a place, the tall one until it's measured and laid out. */
export function layoutOf(place: {
	readonly width: number | undefined;
	readonly height: number | undefined;
}): DuelLayout {
	const { width, height } = place;
	if (width === undefined || height === undefined || width <= 0 || height <= 0) {
		return { sideBySide: false, low: false, tight: false };
	}
	return {
		sideBySide: width >= SIDE_BY_SIDE_FROM || width >= SIDE_BY_SIDE_RATIO * height,
		low: height < LOW_UNDER,
		tight: height < TIGHT_UNDER,
	};
}
