// How a phone lists the players in the clues, the discussion and the vote: one to a row where they all
// fit at once, or two to a row, so that a full table is seen with little scrolling.

/** The most a phone lists one to a row. */
const ONE_TO_A_ROW = 4;

/** Whether `count` players go two to a row on a phone. */
export function crowded(count: number): boolean {
	return count > ONE_TO_A_ROW;
}
