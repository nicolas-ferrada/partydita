// The Daily Trivia's screen on its way, from the press that opens it to its start: one wait, whose
// one shape, its start's, stands for its code and today's status alike, so that what comes fades in
// once, where its shape stood.

/**
 * Whether the screen waits: while its code comes, and then, while its frame's shape still stands for
 * what it shows, until it says that what it shows is there (`coming`: today's status), which it
 * hasn't yet as it mounts. Once it showed, a wait of its own, as after "Try again", has its own shape.
 */
export function dailyWaits(code: boolean, covered: boolean, coming: boolean | undefined): boolean {
	return !code || (covered && coming !== false);
}
