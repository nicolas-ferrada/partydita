// The word the player risks on their turn, as they type it into the board's hidden tiles, in order:
// the turn's alone, so a new turn closes it, and never more letters than hidden tiles. What goes out
// is the board with them in (the protocol's `hiddenWordGuess`).

/** The letters typed so far, lowercase, on the turn they were typed on. */
export interface Risk {
	readonly turn: number;
	readonly typed: readonly string[];
}

/** The letters typed on `turn`, or null where the word isn't being risked on it. */
export function typedOn(risk: Risk | null, turn: number): readonly string[] | null {
	return risk !== null && risk.turn === turn ? risk.typed : null;
}

/** How many hidden tiles are still empty. */
export function leftOf(risk: Risk, board: readonly (string | null)[]): number {
	return board.filter((cell) => cell === null).length - risk.typed.length;
}

/** The letter into the next empty tile, where one is left. */
export function withLetter(risk: Risk, board: readonly (string | null)[], letter: string): Risk {
	return leftOf(risk, board) > 0 ? { ...risk, typed: [...risk.typed, letter] } : risk;
}

/** The last letter typed taken back. */
export function withoutLast(risk: Risk): Risk {
	return { ...risk, typed: risk.typed.slice(0, -1) };
}
