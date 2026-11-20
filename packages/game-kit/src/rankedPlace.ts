// Where each row of a ranked list stands, in rows, as the list lays them out in one column, or in
// two, row by row: the first two places side by side, the next two under them. The list gives each
// row both places, and the game's styles pick the columns (`--ranked-columns`), so that the column
// count is never a layout read in code.

/** A place in a ranked list, from 0, in one column and in two. */
export interface RankedPlace {
	/** Its row in one column. */
	readonly one: number;
	/** Its row in two columns. */
	readonly two: number;
	/** Its column in two: 0 at the left, 1 at the right. */
	readonly side: 0 | 1;
}

/** Where the row ranked at `index`, from 0, stands in one column and in two. */
export function rankedPlaceOf(index: number): RankedPlace {
	return { one: index, two: Math.floor(index / 2), side: index % 2 === 0 ? 0 : 1 };
}

/** How many rows a list of `count` takes, in one column and in two. */
export function rankedRowsOf(count: number): { readonly one: number; readonly two: number } {
	return { one: count, two: Math.ceil(count / 2) };
}
