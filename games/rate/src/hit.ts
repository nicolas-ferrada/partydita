// How a revealed but went, as its sound and the strip tell it, read from the view alone: who guessed
// its number exactly, the guess equal to the number, and whether the table read its author, their
// points reaching what a guess one away scores, as the API documents it, or missed them, with no
// points though someone guessed. No score is copied here: the server counts every point.
import { RATE_GUESS_POINTS, type RatedBut } from '@partydita/protocol';

type Revealed = Pick<RatedBut, 'by' | 'target' | 'guesses' | 'writer'>;

/** Who guessed `but`'s number exactly, as the view lists their guesses. */
export function exactOf(but: Pick<Revealed, 'target' | 'guesses'>): string[] {
	return Object.entries(but.guesses)
		.filter(([, guess]) => guess === but.target)
		.map(([id]) => id);
}

/** The table read `but`'s author: their points reach what a guess one away scores. */
export function tableRead(but: Pick<Revealed, 'writer'>): boolean {
	return but.writer >= RATE_GUESS_POINTS.oneAway;
}

/** The table missed `but`'s author: they scored nothing, though someone guessed. */
export function tableMissed(but: Pick<Revealed, 'guesses' | 'writer'>): boolean {
	return but.writer === 0 && Object.keys(but.guesses).length > 0;
}

/**
 * Whether `but` was a hit for `id`, which plays right as its number shows: their guess was its
 * number, or it's theirs and the table read them.
 */
export function hitFor(but: Revealed, id: string): boolean {
	return exactOf(but).includes(id) || (but.by === id && tableRead(but));
}
