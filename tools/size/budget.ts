// The size budgets, the one place their numbers live. Sizes are brotli at maximum quality.

/** Bytes in a KB. Vite's build log uses the same kilobyte, so its numbers and these line up. */
export const KB = 1000;

/**
 * The entry: every file the browser loads before the app is interactive, without the plaza, the
 * fonts its first screen draws in, which come as it draws, and the texts of the larger language that
 * it waits for, those its first screen shows: the rest come after it. A font's subset that only a
 * rare character fetches counts too.
 */
export const ENTRY_BUDGET = 250.5 * KB;

/** The plaza: its code and its assets, all loaded after the first screen. */
export const PLAZA_BUDGET = 1500 * KB;
