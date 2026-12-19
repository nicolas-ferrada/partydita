// The table's dressings, each a look the plaza offers, by the name the client asks for it by: each
// a piece of its own, its data and its props, fetched as it's first put on. A new one is a file in
// this folder and its line here; the client says which game wears which (its registry).
import type { Dressing } from '../dressing/dressing';

const dressing = (module: Promise<{ readonly default: Dressing }>): Promise<Dressing> =>
	module.then((loaded) => loaded.default);

export const DRESSINGS = {
	/** Dusk round the table, a lamp over it and an envelope at each seat. */
	dusk: () => dressing(import('./dusk')),
	/** A quiz show's lights round the table, and a buzzer at each seat. */
	quizShow: () => dressing(import('./quizShow')),
	/** Green felt on the table, the deck, a hand at each seat, and chips. */
	felt: () => dressing(import('./felt')),
	/** A paper and a pencil at each seat, the fruit bowl and the hourglass. */
	papers: () => dressing(import('./papers')),
	/** Two paddles at each seat, one in each color, and the signpost. */
	paddles: () => dressing(import('./paddles')),
	/** A paddle with a number at each seat. */
	numbers: () => dressing(import('./numbers')),
	/** Letter tiles at each seat, and a balloon tied to the table. */
	tiles: () => dressing(import('./tiles')),
	/** An old TV set in the middle, and a remote with one button at each seat. */
	tv: () => dressing(import('./tv')),
	/** A cup of crayons in the middle, and a sheet with a doodle and a crayon at each seat. */
	sketch: () => dressing(import('./sketch')),
	/** The stage's lights, turned on the table, and the plaza a little darker. */
	stage: () => dressing(import('./stage')),
} as const satisfies Record<string, () => Promise<Dressing>>;

/** A dressing of the table, by its name. */
export type DressingId = keyof typeof DRESSINGS;
