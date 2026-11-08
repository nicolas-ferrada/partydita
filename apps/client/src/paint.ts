// The moment the first screen is up, which whatever loads after it waits for, and a moment after a
// paint when the page has nothing else to do, for work that mustn't hold up a frame.

/** Settles once the browser has painted: a frame, then a task, since it paints in between. */
export const afterPaint = (): Promise<void> =>
	new Promise((resolve) => {
		requestAnimationFrame(() => setTimeout(resolve, 0));
	});

/** The longest a wait for an idle moment lasts, in milliseconds, on a page that never has one. */
const IDLE_WAIT_MS = 1000;

/**
 * Settles after the next paint, in the next moment the browser says it has nothing to do, or right
 * after the paint where it can't say, as Safari.
 */
export const afterPaintIdle = (): Promise<void> =>
	afterPaint().then(
		() =>
			new Promise((resolve) => {
				if (typeof requestIdleCallback === 'function') {
					requestIdleCallback(() => resolve(), { timeout: IDLE_WAIT_MS });
				} else resolve();
			}),
	);
