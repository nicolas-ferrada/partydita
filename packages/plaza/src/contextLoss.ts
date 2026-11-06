// Tells when the plaza's WebGL context is lost for good: lost, and not restored within a grace
// period while the page shows.

/**
 * How long a lost context has to come back while the page shows. Long enough for the browser to
 * bring it back after its graphics process restarts, and short enough that a blank plaza doesn't
 * linger.
 */
export const RESTORE_GRACE_MS = 3000;

/** The browser's timers, which tests stand in for. */
export interface Timers {
	setTimeout(run: () => void, ms: number): number;
	clearTimeout(id: number): void;
}

export interface ContextLossSources {
	/** The canvas whose context is watched. */
	readonly canvas: EventTarget;
	/** The page, which says whether it shows. */
	readonly document: EventTarget & { readonly visibilityState: DocumentVisibilityState };
	readonly timers: Timers;
}

/**
 * Calls `onLost` once if the canvas's context is lost and not restored within the grace period,
 * which runs only while the page shows: a phone may drop a hidden page's context and restore it
 * only once the page shows again. Returns the function that stops watching.
 */
export function watchContextLoss(sources: ContextLossSources, onLost: () => void): () => void {
	const { canvas, document, timers } = sources;
	let lost = false;
	let timer: number | undefined;

	const disarm = (): void => {
		if (timer === undefined) return;
		timers.clearTimeout(timer);
		timer = undefined;
	};
	// A page that shows again gets the whole grace period anew.
	const arm = (): void => {
		if (!lost || timer !== undefined || document.visibilityState !== 'visible') return;
		timer = timers.setTimeout(() => {
			timer = undefined;
			stop();
			onLost();
		}, RESTORE_GRACE_MS);
	};

	const onContextLost = (event: Event): void => {
		// Without it, the browser never restores the context.
		event.preventDefault();
		lost = true;
		arm();
	};
	const onContextRestored = (): void => {
		lost = false;
		disarm();
	};
	const onVisibilityChange = (): void => {
		if (document.visibilityState === 'visible') arm();
		else disarm();
	};

	canvas.addEventListener('webglcontextlost', onContextLost);
	canvas.addEventListener('webglcontextrestored', onContextRestored);
	document.addEventListener('visibilitychange', onVisibilityChange);

	const stop = (): void => {
		disarm();
		canvas.removeEventListener('webglcontextlost', onContextLost);
		canvas.removeEventListener('webglcontextrestored', onContextRestored);
		document.removeEventListener('visibilitychange', onVisibilityChange);
	};
	return stop;
}
