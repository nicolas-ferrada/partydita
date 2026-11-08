// The page's timers, injected so that what waits on them runs in tests without waiting.

/** `setTimeout` and `clearTimeout`, as the page's, or a test's that runs only when told. */
export interface Timers {
	setTimeout(run: () => void, ms: number): number;
	clearTimeout(id: number): void;
}
