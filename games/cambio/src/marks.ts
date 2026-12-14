// What a screen that watches shows over each player's face as the block plays: their verdict on the
// microgame on screen, a check or a cross, as soon as the view's results have it, a bot's too, which
// may come before its play ends. Nothing over one the room hasn't decided yet.
import type { CambioView } from '@partydita/protocol';

/** A verdict as it shows over a face: 1 passed, 0 failed. */
export type Mark = 1 | 0;

/** Each player's verdict on microgame `i` of the view's block, by id, where the view has one. */
export function marksOf(
	view: Pick<CambioView, 'in' | 'results'>,
	i: number,
): Readonly<Record<string, Mark>> {
	const marks: Record<string, Mark> = {};
	for (const id of view.in) {
		const verdict = view.results[id]?.[i] ?? null;
		if (verdict !== null) marks[id] = verdict;
	}
	return marks;
}
