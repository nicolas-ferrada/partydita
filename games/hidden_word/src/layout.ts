// How the turn lays out in the game's own place, never the window's, which the strip shares: short,
// as the production client's short screen, with less room between its parts, a smaller balloon and
// keys, the help in one line and no turn order; and on a low place much wider than tall, the keys
// beside the rest, as the production client lays them out on a phone turned sideways.
import { lowAndWide } from '@partydita/game-kit';

/**
 * Under this, in CSS pixels, the place is short: the production client's short screen, a window
 * under 700 px tall, less its own bar's 56.
 */
export const SHORT_UNDER = 644;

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
	const { height } = place;
	return { short: height !== undefined && height < SHORT_UNDER, side: keys && lowAndWide(place) };
}
