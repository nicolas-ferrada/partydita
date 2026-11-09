// What the player picked, as their screen shows it: their tap at once, while its ask is on its way,
// and the one the server holds, from their private view, once the room had its say, so that a pick
// the room didn't take never shows as theirs. It reads only what it's given, and keeps nothing.

/** The player's last tap: what they picked, for which question, and their private view then. */
export interface ChoiceTap<Choice> {
	readonly choice: Choice;
	/** What it answers, as the game tells one from the next: a ballot, a question's index. */
	readonly question: string | number;
	/** The player's private view when they tapped, to tell a newer one. */
	readonly heard: unknown;
}

/**
 * The choice the screen shows: the player's last tap while its ask is on its way, and the one the
 * server holds once the ask was refused or got no answer, a newer private view came, or the
 * question is another.
 */
export function shownChoice<Choice>(
	tap: ChoiceTap<Choice> | null,
	now: {
		readonly question: string | number;
		/** The player's private view now. */
		readonly heard: unknown;
		/** The tap's ask was refused or got no answer. */
		readonly failed: boolean;
		/** The choice the private view holds for this question, or null. */
		readonly server: Choice | null;
	},
): Choice | null {
	const current = tap !== null && tap.question === now.question && tap.heard === now.heard;
	return current && !now.failed ? tap.choice : now.server;
}
