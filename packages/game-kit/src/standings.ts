// Everyone's totals in order, as the server counts them: never added up here, only ordered. Equal
// totals share a place, and those who left keep theirs, as does the audience's seat. Where a game
// broke a tie at the top, its winners come first and alone take the first place. Its own module,
// with nothing else of game-kit, so that the app reads a last game's result without drawing a game.

/** One row of the standings. */
export interface Standing {
	readonly id: string;
	readonly total: number;
	/** From 1. Equal totals share a place, and the next total takes the place after all of them. */
	readonly place: number;
	/** Another has the same place. */
	readonly tied: boolean;
}

/**
 * Everyone in `totals`, most first. Equal totals go in the order of `order`, then the rest as
 * `totals` lists them. Among the best totals, the `winners` the game names come first and take the
 * first place alone, as when it broke a tie.
 */
export function standingsOf(
	totals: Readonly<Record<string, number>>,
	order: readonly string[],
	winners: readonly string[] = [],
): readonly Standing[] {
	const rows = Object.entries(totals).map(([id, total], listed) => {
		const at = order.indexOf(id);
		return { id, total, rank: at < 0 ? order.length + listed : at };
	});
	const best = Math.max(...rows.map((row) => row.total));
	const first = (row: { readonly id: string; readonly total: number }): boolean =>
		row.total === best && winners.includes(row.id);
	const broken = rows.some(first);
	rows.sort((a, b) => b.total - a.total || Number(first(b)) - Number(first(a)) || a.rank - b.rank);
	// Ahead of a row: a greater total, or, where the tie at the top was broken, a winner beside it.
	const ahead = (row: (typeof rows)[number], other: (typeof rows)[number]): boolean =>
		other.total > row.total || (broken && first(other) && !first(row) && other.total === row.total);
	const places = rows.map((row) => 1 + rows.filter((other) => ahead(row, other)).length);
	return rows.map(({ id, total }, i) => ({
		id,
		total,
		place: places[i] ?? 1,
		tied: places.filter((place) => place === places[i]).length > 1,
	}));
}
