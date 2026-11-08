// When the vote's verdict shows: after a moment of suspense, as in the production client, at about
// the same moment on every screen. The moment counts from when this screen saw the result come, on
// the server's clock, which every screen saw within a moment of the others, since the server sends
// it to all of them at once: no length of the phase is copied from the server, only its deadline
// read. A screen that came in on the result, as on joining or coming back from reconnecting, shows
// the verdict at once, and no suspense.

/** How long the suspense lasts before the verdict, at the normal timers: its dots, and a beat. */
export const SUSPENSE_MS = 1_600;

/**
 * When the verdict shows, on the server's clock: `SUSPENSE_MS`, longer with longer timers, after
 * `seenAt`, when this screen saw the result come, and never after the phase's `deadline`. Null for
 * at once: a screen that didn't see the result come, or before the server's clock is known.
 */
export function verdictAt({
	seenAt,
	deadline,
	timeScale,
}: {
	readonly seenAt: number | null;
	readonly deadline: number | null;
	readonly timeScale: number;
}): number | null {
	if (seenAt === null) return null;
	const at = seenAt + SUSPENSE_MS * timeScale;
	return deadline === null ? at : Math.min(at, deadline);
}

/** A screen as the verdict reads it: its phase and its round, and whether the room is live. */
export interface Seen {
	readonly phase: string | null;
	readonly round: number | null;
	readonly runoff: boolean;
	readonly live: boolean;
}

/**
 * Whether `now` brings the vote's result as it comes, after `before`: a screen that saw the vote, or
 * anything else before the result, while the room was live. Not a first screen, nor one back from
 * reconnecting, which can come at any moment of the phase.
 */
export function sawResultCome(before: Seen | null, now: Seen): boolean {
	if (now.phase !== 'vote_result' || before === null || !before.live || !now.live) return false;
	return (
		before.phase !== 'vote_result' || before.round !== now.round || before.runoff !== now.runoff
	);
}
