// The shape of a game's own place, never the window's, which the strip shares, that more than one
// game, or game-kit's stage, lays itself out by. Its own module, with nothing else of game-kit.

/** Under this, in CSS pixels, a place much wider than tall is a phone's turned sideways. */
const LOW_UNDER = 480;

/**
 * How much wider than tall a low place is: the production client's "wider than tall", by half again,
 * since under the strip, a phone held upright leaves the game a place about as wide as it's tall,
 * whose halves would be too narrow for two parts side by side.
 */
const WIDE_RATIO = 1.5;

/**
 * Whether a place, unknown until it's measured, is low and much wider than tall, as a phone's turned
 * sideways: there, a game puts beside its phase what would leave it too little height under it.
 */
export function lowAndWide(place: {
	readonly width: number | undefined;
	readonly height: number | undefined;
}): boolean {
	const { width, height } = place;
	if (width === undefined || height === undefined) return false;
	return height < LOW_UNDER && width >= WIDE_RATIO * height;
}
