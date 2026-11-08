// Who the player may vote for, and how many point at each player, as the public view says them. The
// server counts the votes; this only reads what it sent.
import type { ImpostorView } from '@partydita/protocol';

/**
 * Whom the player may vote for: in a runoff its candidates, else every seated player, never
 * themselves. In the room's order.
 */
export function ballotOf(
	view: Pick<ImpostorView, 'players' | 'runoff' | 'candidates'>,
	you: string,
): readonly string[] {
	return view.players.filter(
		(id) =>
			id !== you && (!view.runoff || view.candidates === null || view.candidates.includes(id)),
	);
}

/** How many seated players point at each player, by the one pointed at: only those with any. */
export function suspicionsOn(
	view: Pick<ImpostorView, 'players' | 'suspicions'>,
): ReadonlyMap<string, number> {
	const counts = new Map<string, number>();
	for (const who of view.players) {
		const target = Object.prototype.hasOwnProperty.call(view.suspicions, who)
			? view.suspicions[who]
			: undefined;
		if (target !== undefined) counts.set(target, (counts.get(target) ?? 0) + 1);
	}
	return counts;
}

/** Whom the player points at, from the public view, or null. */
export function suspectOf(view: Pick<ImpostorView, 'suspicions'>, you: string): string | null {
	return Object.prototype.hasOwnProperty.call(view.suspicions, you)
		? (view.suspicions[you] ?? null)
		: null;
}

/** The player's last tap on the vote: whom, in which ballot, and the private view as it was then. */
export interface VoteTap {
	readonly id: string;
	/** The ballot it was cast in, as its round and whether it's the runoff. */
	readonly ballot: string;
	/** The player's private view when they tapped, to tell a newer one. */
	readonly heard: unknown;
}

/**
 * The vote the screen shows: the player's last tap, at once, while its vote is on its way, and the
 * one the server holds, from the private view, once the tap's request was refused or got no
 * answer, a newer private view came, or the ballot is another. So a change the room didn't take
 * never shows as the player's vote.
 */
export function shownVote(
	tap: VoteTap | null,
	now: {
		readonly ballot: string;
		readonly heard: unknown;
		/** The latest vote's request was refused or got no answer. */
		readonly failed: boolean;
		/** The vote the private view holds, or null. */
		readonly server: string | null;
	},
): string | null {
	const current = tap !== null && tap.ballot === now.ballot && tap.heard === now.heard;
	return current && !now.failed ? tap.id : now.server;
}
