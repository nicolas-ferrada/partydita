// How the turn lays out in the game's own place, never the window's, which the strip shares: short,
// as the production client's short screen, with less room between its parts, a smaller balloon and
// keys, the help in one line and no turn order; and on a low place much wider than tall, the keys
// beside the rest, as the production client lays them out on a phone turned sideways.

/**
 * Under this, in CSS pixels, the place is short: the production client's short screen, a window
 * under 700 px tall, less its own bar's 56.
 */
export const SHORT_UNDER = 644;

/** Under this, in CSS pixels, a place much wider than tall puts its keys beside the rest. */
const LOW_UNDER = 480;

/**
 * How much wider than tall a low place is to put its keys beside the rest: the production client's
 * "wider than tall", by half again, since under the strip, a phone held upright leaves the game a
 * place about as wide as it's tall, whose halves would be too narrow for the keys and the board.
 */
const SIDE_RATIO = 1.5;

export interface TurnLayout {
	readonly short: boolean;
	/** The keys go beside the header and the board. */
	readonly side: boolean;
}

/** The layout of a place, unknown until it's measured, with `keys` at its foot or none. */
export function layoutOf(
	place: { readonly width: number | undefined; readonly height: number | undefined },
	keys: boolean,
): TurnLayout {
	const { width, height } = place;
	if (width === undefined || height === undefined) return { short: false, side: false };
	return {
		short: height < SHORT_UNDER,
		side: keys && height < LOW_UNDER && width >= SIDE_RATIO * height,
	};
}
