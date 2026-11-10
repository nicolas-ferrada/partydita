// What the player picked, as their screen shows it: their tap at once, while its ask is on its way,
// and the one the server holds, from their private view, once the room had its say, so that a pick
// the room didn't take never shows as theirs. In the audience, where no private view says what they
// sent, the tap the room took stays theirs until the question changes. It reads only what it's
// given, and keeps nothing.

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
 * question is another. In the audience, a newer private view, the seat's, never takes the tap's
 * place: the room keeps the vote with no view of it.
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
		/** The player is in the audience (`ScreenRoom.inAudience`). False where left out. */
		readonly audience?: boolean;
	},
): Choice | null {
	const current =
		tap !== null &&
		tap.question === now.question &&
		(now.audience === true || tap.heard === now.heard);
	return current && !now.failed ? tap.choice : now.server;
}
