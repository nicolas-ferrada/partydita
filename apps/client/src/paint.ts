// The moment the first screen is up, which whatever loads after it waits for.

/** Settles once the browser has painted: a frame, then a task, since it paints in between. */
export const afterPaint = (): Promise<void> =>
	new Promise((resolve) => {
		requestAnimationFrame(() => setTimeout(resolve, 0));
	});
