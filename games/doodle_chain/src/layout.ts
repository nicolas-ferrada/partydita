// How a drawing turn lays out in the game's own place, never the window's, which the strip shares:
// on a place wider than tall, as a computer's or a phone turned sideways, the phrase across the top
// and under it the pad beside the rest, as tall as the place leaves it; and on a short place, as a
// short phone's or one turned sideways, tight, so that the pad keeps the height: the header in one
// row and the phrase in one line.

/**
 * Under this, in CSS pixels, the place is short: the production client's short screen, a window
 * under 700 px tall, less its own bar's 56.
 */
export const SHORT_UNDER = 644;

/**
 * How much wider than tall a place puts the pad beside the rest: a little, since a phone held
 * upright can leave the game a place about as wide as it's tall for a moment, as it gives the turn
 * the screen's height, whose halves would be too narrow for the pad and the tools.
 */
const BESIDE_RATIO = 1.2;

export interface DrawLayout {
	/**
	 * The phrase across the top and the pad beside the tools under it, rather than the pad under the
	 * one and over the others.
	 */
	readonly beside: boolean;
	/** The header in one row and the phrase in one line, with less room between the parts. */
	readonly tight: boolean;
}

/** The layout of a place, the tall one until it's measured. */
export function drawLayoutOf(place: {
	readonly width: number | undefined;
	readonly height: number | undefined;
}): DrawLayout {
	const { width, height } = place;
	if (width === undefined || height === undefined || width <= 0 || height <= 0) {
		return { beside: false, tight: false };
	}
	return { beside: width >= BESIDE_RATIO * height, tight: height < SHORT_UNDER };
}
