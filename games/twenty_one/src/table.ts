// Whom the player plays against in the hand on screen, and everyone else, table by table: the
// player's rivals, in their table's order, then each other table in the server's order, as one line
// that names who sits there, says who of them stood or ended, and once every hand turned, who won
// there and with what, in the same words as the player's own table. Only those dealt into the hand
// count: the tables may still name one who left, who has none. It reads the view: who won is the
// server's, as `verdictOf` reads it.
import { verdictOf, type Verdict } from './result';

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
const dealt = (view: Pick<Seating, 'hands'>, id: string): boolean =>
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

/** Someone at another table, as its line shows them. */
export interface TableSeat {
	readonly id: string;
	/** They stood, as the table shows it, or the hand settled, which ended everyone's. */
	readonly done: boolean;
}

/** What a table's line says of who won there: one or more, with their total, or that all went over. */
export type TableVerdict = Extract<Verdict, { readonly kind: 'won' | 'allBust' }>;

/** Another table, as one line shows it. */
export interface TableLine {
	/** Who sits there, in the table's order. */
	readonly seats: readonly TableSeat[];
	/** Who won there, once every hand turned and the view says so; else null. */
	readonly verdict: TableVerdict | null;
}

/** A hand, while it's played or once it settled, as the lines read it. */
type LinesView = {
	readonly hands: Readonly<Record<string, { readonly done: boolean }>>;
};

/**
 * Each of the `others` tables of the hand in `view` as a line: who sits there, each done where the
 * table shows they stood, or everyone where the hand `settled`, as its result's view; and once
 * every hand `turned`, who won there, as the player's own table's verdict says it, or nothing where
 * the view says neither, as at a table left with one.
 */
export function tableLinesOf(
	view: LinesView,
	others: Rows['others'],
	settled: Parameters<typeof verdictOf>[0] | null,
	turned: boolean,
): TableLine[] {
	return others.map((table) => {
		const verdict = settled === null ? null : verdictOf(settled, table, turned);
		return {
			seats: table.map((id) => ({
				id,
				done: settled !== null || (dealt(view, id) && view.hands[id]?.done === true),
			})),
			verdict: verdict?.kind === 'won' || verdict?.kind === 'allBust' ? verdict : null,
		};
	});
}
