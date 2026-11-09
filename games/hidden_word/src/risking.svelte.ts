// Risking the word on the player's turn, for the board, which shows the letters typed, and the keys,
// which type them: open from "Risk the word", closed by Cancel, Back or a new turn, the letters
// going into the hidden tiles in order. Nothing goes out from here: the keys send the board with
// them in.
import { leftOf, typedOn, withLetter, withoutLast, type Risk } from './risk';

/** The turn the player can risk the word on: the view's while it's their turn. */
export interface RiskTurn {
	readonly turn: number;
	readonly board: readonly (string | null)[];
}

export interface Risking {
	/** The letters typed so far, lowercase, or null while the word isn't being risked. */
	readonly typed: readonly string[] | null;
	/** How many hidden tiles are still empty while it's risked, or null. */
	readonly left: number | null;
	open(): void;
	cancel(): void;
	/** A letter into the next empty tile, where one is left. */
	type(letter: string): void;
	erase(): void;
}

/** Risking the word on `on()`'s turn, which is null while it isn't the player's. */
export function createRisking(on: () => RiskTurn | null): Risking {
	let risk = $state.raw<Risk | null>(null);
	// The risk on the turn on screen, the player's: none once the turn moves on.
	const current = (): Risk | null => {
		const at = on();
		return at !== null && typedOn(risk, at.turn) !== null ? risk : null;
	};
	return {
		get typed() {
			return current()?.typed ?? null;
		},
		get left() {
			const now = current();
			const at = on();
			return now === null || at === null ? null : leftOf(now, at.board);
		},
		open() {
			const at = on();
			if (at !== null) risk = { turn: at.turn, typed: [] };
		},
		cancel() {
			risk = null;
		},
		type(letter) {
			const now = current();
			const at = on();
			if (now !== null && at !== null) risk = withLetter(now, at.board, letter);
		},
		erase() {
			const now = current();
			if (now !== null) risk = withoutLast(now);
		},
	};
}
