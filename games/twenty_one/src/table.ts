// Whom the player plays against in the hand on screen, and everyone else, table by table, as the
// production client lists them: the player's rivals first, in their table's order, then each other
// table in the server's order, a divider between two. Only those dealt into the hand have a row:
// the tables may still name one who left, who has none.

/** A hand as its view seats it. */
type Seating = {
	readonly hands: Readonly<Record<string, unknown>>;
	readonly tables: readonly (readonly string[])[];
};

/** The hand's rows, as the screen lists them. */
export interface Rows {
	/** The others at the player's table: none for one who watches, or who sits alone. */
	readonly rivals: readonly string[];
	/** Every other table, each with a row at least. */
	readonly others: readonly (readonly string[])[];
}

/** Whether `id` was dealt into the hand: never Object's own keys, for an id as `constructor`. */
const dealt = (view: Seating, id: string): boolean =>
	Object.prototype.hasOwnProperty.call(view.hands, id);

/** The rows of the hand in `view`, as the player `you` sees them. */
export function rowsOf(view: Seating, you: string): Rows {
	const mine = (table: readonly string[]): boolean => table.includes(you);
	const inHand = (table: readonly string[]): string[] => table.filter((id) => dealt(view, id));
	return {
		rivals: view.tables.filter(mine).flatMap((table) => inHand(table).filter((id) => id !== you)),
		others: view.tables
			.filter((table) => !mine(table))
			.map(inHand)
			.filter((table) => table.length > 0),
	};
}

/** A row at the other tables. */
export interface OtherRow {
	readonly id: string;
	/** It starts a table after another, under a divider. */
	readonly divided: boolean;
}

/**
 * The other tables' rows as one list, each by its player, so that a row keeps its place, and its
 * cards, as one before it goes.
 */
export function otherRowsOf(others: Rows['others']): OtherRow[] {
	return others.flatMap((table, index) =>
		table.map((id, at) => ({ id, divided: index > 0 && at === 0 })),
	);
}
