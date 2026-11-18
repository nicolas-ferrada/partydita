// As the page hides, or is left, the player stops where they are, and the room is told at once. The
// frames walk the player and tell where they are, and a hidden page draws none: the keys are let go
// as it hides, but the walk that says they stopped would wait for the page to show again, while the
// others watch them walk on.
import type { Crowd } from './avatars/crowd';
import type { WalkReport } from './walkReport';

export interface StopWhenHiddenOptions {
	/** The page, which says when it hides. */
	readonly page: EventTarget & { readonly visibilityState: DocumentVisibilityState };
	/** The window, which says when the page is left. */
	readonly window: EventTarget;
	readonly crowd: Pick<Crowd, 'stop'>;
	/** The player's avatar in the crowd. */
	readonly player: number;
	readonly report: Pick<WalkReport, 'tellNow'>;
	/** Whether anything walks the player now: not at a table, where they sit or head for their seat. */
	readonly walks: () => boolean;
}

/**
 * Stops the player where they are as the page hides or is left, unless they're at a table, and
 * tells their walk at once, with no frame drawn, until the returned function stops it.
 */
export function stopWhenHidden({
	page,
	window,
	crowd,
	player,
	report,
	walks,
}: StopWhenHiddenOptions): () => void {
	const stop = (): void => {
		if (walks()) crowd.stop(player);
		report.tellNow();
	};
	const onVisibility = (): void => {
		if (page.visibilityState !== 'visible') stop();
	};
	page.addEventListener('visibilitychange', onVisibility);
	window.addEventListener('pagehide', stop);
	return () => {
		page.removeEventListener('visibilitychange', onVisibility);
		window.removeEventListener('pagehide', stop);
	};
}
