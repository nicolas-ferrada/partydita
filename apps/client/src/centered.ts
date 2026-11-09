// Where the game goes at a table, from the page's shape alone: centered over the plaza, at its
// column's width, with the table framed in the space to the column's left, on a page in landscape
// whose spaces beside the column have room for a table, as a computer's; and under the strip along
// the top anywhere else, as on a phone, turned sideways too. The game keeps the production client's
// look, centered, and gets the screen's whole height. The table's six seats fill the space's width:
// on a space narrower than TABLE_SPACE, the names over its end seats fall on their neighbours'.
import { COLUMN_WIDTH } from '@partydita/game-kit/column';
import type { Viewport } from './panelFold';

/**
 * The narrowest space to the left of the game's column, in CSS pixels, that frames a table of six.
 * From about 280 px, the names over any two seats stand a name's height apart, or 45 px across, and
 * under it, the end seats' names fall on their neighbours', 23 px across. With the column's 560 px,
 * it takes a page at least 1160 px wide. Phones turned sideways, 640 to 932 px wide, leave 40 to
 * 186 px.
 */
export const TABLE_SPACE = 300;

/** Whether the game goes centered over the plaza on a page `width` by `height` CSS pixels. */
export function centersGame(width: number, height: number): boolean {
	// Landscape as CSS has it: a square page is in portrait.
	return width > height && (width - COLUMN_WIDTH) / 2 >= TABLE_SPACE;
}

export interface Centered {
	/** A store's subscribe: calls `run` with whether the game goes centered, now and on changes. */
	subscribe(run: (centered: boolean) => void): () => void;
	readonly centered: boolean;
}

/** Follows the page's shape for as long as the page lives, telling only when the layout changes. */
export function followCentered(viewport: Viewport): Centered {
	const now = (): boolean => centersGame(viewport.innerWidth, viewport.innerHeight);
	let centered = now();
	const runs = new Set<(centered: boolean) => void>();
	viewport.addEventListener('resize', () => {
		if (now() === centered) return;
		centered = !centered;
		for (const run of [...runs]) run(centered);
	});
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(centered);
			return () => {
				runs.delete(entry);
			};
		},
		get centered() {
			return centered;
		},
	};
}
