// Everyone's totals in order, as the server counts them: never added up here, only ordered. Equal
// totals share a place, and those who left keep theirs, as does the audience's seat. Its own module,
// with nothing else of game-kit, so that the app reads a last game's result without drawing a game.

/** One row of the standings. */
export interface Standing {
	readonly id: string;
	readonly total: number;
	/** From 1. Equal totals share a place, and the next total takes the place after all of them. */
	readonly place: number;
	/** Another has the same total, so they share the place. */
	readonly tied: boolean;
}

/**
 * Everyone in `totals`, most first. Equal totals go in the order of `order`, then the rest as
 * `totals` lists them.
 */
export function standingsOf(
	totals: Readonly<Record<string, number>>,
	order: readonly string[],
): readonly Standing[] {
	const rows = Object.entries(totals).map(([id, total], listed) => {
		const at = order.indexOf(id);
		return { id, total, rank: at < 0 ? order.length + listed : at };
	});
	rows.sort((a, b) => b.total - a.total || a.rank - b.rank);
	return rows.map(({ id, total }) => {
		// Most first, so the first row with this total has every greater one above it.
		const place = 1 + rows.findIndex((row) => row.total === total);
		const tied = rows.filter((row) => row.total === total).length > 1;
		return { id, total, place, tied };
	});
}
