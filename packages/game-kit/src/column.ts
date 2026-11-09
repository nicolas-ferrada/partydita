// How wide a game's column is, as the production client lays its screens out, and how wide it grows
// where the page gives it more room. Its own module, with nothing else of game-kit, so that the app
// centers a game over the plaza at its width without loading any of game-kit's components into the
// entry.

/** The widest a game's column grows, in CSS pixels: a phone's whole width, and a computer's read. */
export const COLUMN_WIDTH = 560;

/**
 * The widest a game's column grows where the page gives it more room, as the app's table on a wide
 * screen does (`--kit-column`), in CSS pixels: past it, a row's name and what it says at its other
 * end read too far apart.
 */
export const WIDE_COLUMN_WIDTH = 800;

/**
 * The widest a game's foot grows where it goes beside the rest (`Frame`'s `side`), as the production
 * client lays its keys out on a phone turned sideways, in CSS pixels: half the place, up to this. The
 * column then grows by as much, so the rest keeps a column's width beside it.
 */
export const SIDE_WIDTH = 440;
