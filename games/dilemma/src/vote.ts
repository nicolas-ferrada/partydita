// What someone in the audience voted, as their screen keeps it. The room keeps each member's last
// vote with no view of it, so the screen keeps the last they sent on the dilemma, at once, and puts
// back the one before where the room refuses it: it's their pick as the halves show it, and theirs at
// the reveal, never the seat's. Nothing here is logged.
import type { DilemmaSide } from '@partydita/protocol';

/** A vote someone in the audience sent. */
export interface Vote {
	/** The dilemma it picks in, by its index. */
	readonly index: number;
	readonly choice: DilemmaSide;
}

/** The side kept as the vote on the dilemma `index`, or null: none yet, or one on another. */
export function votedOn(vote: Vote | null, index: number): DilemmaSide | null {
	return vote?.index === index ? vote.choice : null;
}

/**
 * The vote kept once the room answered `sent`: where it refused it, the one kept `before` it, unless
 * another went since; otherwise the one kept, even unanswered, since "Try again" sends the same.
 */
export function voteAnswered(
	kept: Vote | null,
	sent: Vote,
	before: Vote | null,
	refused: boolean,
): Vote | null {
	return refused && kept === sent ? before : kept;
}
