// Who the player may point at or vote for, who points at whom, and a closed ballot's count, as the
// public view says them. The server counts the votes; this only orders what it sent.
import type { ImpostorReveal, ImpostorView } from '@partydita/protocol';

/**
 * Whom the player may vote for: in a runoff its candidates, else every seated player, never
 * themselves. In the view's order.
 */
export function ballotOf(
	view: Pick<ImpostorView, 'players' | 'runoff' | 'candidates'>,
	you: string,
): readonly string[] {
	const among = view.runoff && view.candidates !== null ? view.candidates : view.players;
	return among.filter((id) => id !== you);
}

/** Who points at each player, by the one pointed at, in the order they're listed in `players`. */
export function suspectedBy(
	view: Pick<ImpostorView, 'players' | 'suspicions'>,
): ReadonlyMap<string, readonly string[]> {
	const by = new Map<string, string[]>();
	for (const who of view.players) {
		const target = Object.prototype.hasOwnProperty.call(view.suspicions, who)
			? view.suspicions[who]
			: undefined;
		if (target !== undefined) by.set(target, [...(by.get(target) ?? []), who]);
	}
	return by;
}

export interface Tallied {
	readonly id: string;
	readonly votes: number;
}

/**
 * A closed ballot's count, most votes first, and those with as many in the order of `players`, then
 * anyone else who got a vote. Only those who got one.
 */
export function tallyOf(reveal: ImpostorReveal, players: readonly string[]): readonly Tallied[] {
	const order = (id: string): number => {
		const at = players.indexOf(id);
		return at < 0 ? players.length : at;
	};
	return Object.entries(reveal.tally)
		.filter(([, votes]) => votes > 0)
		.map(([id, votes]) => ({ id, votes }))
		.sort((a, b) => b.votes - a.votes || order(a.id) - order(b.id));
}
