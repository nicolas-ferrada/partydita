// The game's totals in order, for the podium: as the server counts them, never added up here.
// Those who left keep theirs, and so does the audience's seat.

export interface Standing {
	readonly id: string;
	readonly total: number;
	/** From 1. Equal totals share a place. */
	readonly place: number;
}

/**
 * Everyone in `scores`, most points first, and those with as many in the order of `players`, then
 * the rest as the scores list them.
 */
export function standingsOf(
	scores: Readonly<Record<string, number>>,
	players: readonly string[],
): readonly Standing[] {
	const ids = Object.keys(scores);
	const order = (id: string): number => {
		const at = players.indexOf(id);
		return at < 0 ? players.length + ids.indexOf(id) : at;
	};
	const sorted = Object.entries(scores)
		.map(([id, total]) => ({ id, total }))
		.sort((a, b) => b.total - a.total || order(a.id) - order(b.id));
	return sorted.map(({ id, total }) => ({
		id,
		total,
		place: 1 + sorted.filter((other) => other.total > total).length,
	}));
}
