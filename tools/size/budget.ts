// The size budgets, the one place their numbers live. Sizes are brotli at maximum quality.

/** Bytes in a KB. Vite's build log uses the same kilobyte, so its numbers and these line up. */
export const KB = 1000;

/** The entry: every file the browser loads before the app is interactive, without the plaza. */
export const ENTRY_BUDGET = 250 * KB;

/** The plaza: its code and its assets, all loaded after the first screen. */
export const PLAZA_BUDGET = 1500 * KB;
