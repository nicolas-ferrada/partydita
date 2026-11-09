// Who has done what the step asks, as the who's-done row shows it, never what they did: the faces
// of who did it, in the view's order, and how many of how many, counted as who's ready is
// (`readyOf`), bots included, since they act as players do. So the row never reads "3/2", never
// waits on one who's away, and shows a face for each one it counts.
import type { GameSeat } from './context';
import { readyOf, type ReadyCount } from './ready';

/** Who's done: whose faces the row shows, and its count. */
export interface Done {
	/** Who did it, in the view's order: those the count counts. */
	readonly by: readonly string[];
	readonly count: ReadyCount;
}

/** Who of the seated `players` did it, by the view's `done`, as the row shows them. */
export function doneOf(
	view: { readonly players: readonly string[]; readonly done: readonly string[] },
	seatOf: (id: string) => GameSeat | undefined,
): Done {
	const count = readyOf({ players: view.players, ready: view.done }, seatOf, { bots: true });
	const by = view.done.filter((id) => view.players.includes(id) && seatOf(id) !== undefined);
	return { by, count };
}
