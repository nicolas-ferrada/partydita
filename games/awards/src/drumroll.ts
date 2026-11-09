// An award's drumroll, as the production client beats it, faster and faster from the moment the
// award shows to the moment its winners do, on the server's clock, so that every screen beats and
// reveals at once. Its beats are shares of the view's own drumroll, from `shownAt` to `revealAt`,
// so that no length of the server's is copied here: only the production client's rhythm.
import type { AwardsView } from '@partydita/protocol';

/**
 * The production client's beats, each as a share of the drumroll: the first as the award shows,
 * then nearer and nearer one another, the last just before the reveal.
 */
export const DRUM_BEATS = [0, 0.26, 0.46, 0.62, 0.74, 0.832, 0.9, 0.952] as const;

/** An award's drumroll at a moment: how far it went, and what comes next. */
export interface Drumroll {
	/** How many beats were heard, from none to every one. */
	readonly beats: number;
	/** The winners show. */
	readonly revealed: boolean;
	/** When the next beat, or the reveal, comes on the server's clock, or null once revealed. */
	readonly next: number | null;
}

/**
 * The drumroll of the award the view shows, with the server's clock at `now`: every beat from its
 * own moment on, and the winners from `revealAt` on, as a screen that comes in after it shows them
 * at once. Before the clock is known, nothing: no beat, and no winner shown ahead of the room.
 */
export function drumrollOf(
	{ shownAt, revealAt }: Pick<AwardsView, 'shownAt' | 'revealAt'>,
	now: number | null,
): Drumroll {
	if (now !== null && now >= revealAt) {
		return { beats: DRUM_BEATS.length, revealed: true, next: null };
	}
	// Each beat on the server's clock, in whole milliseconds, as the view's times are.
	const span = Math.max(0, revealAt - shownAt);
	const times = DRUM_BEATS.map((share) => shownAt + Math.round(share * span));
	const beats = now === null ? 0 : times.filter((at) => at <= now).length;
	return { beats, revealed: false, next: times[beats] ?? revealAt };
}
