// Where the game goes at a table, from the page's shape alone: centered over the plaza, with the
// table framed in the space to the game's left, on a page in landscape whose spaces beside the
// game's column have room for a table, as a computer's; and under the strip along the top anywhere
// else, as on a phone, turned sideways too. The game keeps the production client's look, centered,
// and gets the screen's whole height. The table's six seats fill the space's width: on a space
// narrower than TABLE_SPACE, the names over its end seats fall on their neighbours'. Centered, the
// game takes about GAME_SHARE of the page's width, rim included, gives width up first to keep that
// room on both sides, down to its column, and grows no wider than its column reads well with room
// around it.
import { COLUMN_WIDTH, WIDE_COLUMN_WIDTH } from '@partydita/game-kit/column';

/** The page's window, which says its size and when it changes. */
export type Viewport = EventTarget & {
	readonly innerWidth: number;
	readonly innerHeight: number;
};

/**
 * The narrowest space to the left of the game's column, in CSS pixels, that frames a table of six.
 * From about 280 px, the names over any two seats stand a name's height apart, or 45 px across, and
 * under it, the end seats' names fall on their neighbours', 23 px across. With the column's 560 px,
 * it takes a page at least 1160 px wide. Phones turned sideways, 640 to 932 px wide, leave 40 to
 * 186 px.
 */
export const TABLE_SPACE = 300;

/**
 * The share of the page's width the game takes centered, rim included: the rest is the plaza, half
 * on each side, so that the game has room and the plaza still frames the table.
 */
export const GAME_SHARE = 0.6;

/**
 * The widest the game goes centered, rim included, in CSS pixels: its column reads well no wider
 * than game-kit's WIDE_COLUMN_WIDTH, and past a quarter of that on each side, the room around it
 * would only be the table's empty top. Reached on pages from 2000 px wide.
 */
export const GAME_MAX = 1.5 * WIDE_COLUMN_WIDTH;

/** Whether the game goes centered over the plaza on a page `width` by `height` CSS pixels. */
export function centersGame(width: number, height: number): boolean {
	// Landscape as CSS has it: a square page is in portrait.
	return width > height && (width - COLUMN_WIDTH) / 2 >= TABLE_SPACE;
}

/**
 * How wide the game goes centered over a page `width` CSS pixels wide, rim included: GAME_SHARE of
 * it, but no wider than leaves TABLE_SPACE on each side, nor than GAME_MAX, and no narrower than
 * its column. Its sides are whole pixels, so that its edges fall on the screen's pixels.
 */
export function gameWidth(width: number): number {
	const wanted = Math.max(
		COLUMN_WIDTH,
		Math.min(width * GAME_SHARE, width - 2 * TABLE_SPACE, GAME_MAX),
	);
	return width - 2 * Math.floor((width - wanted) / 2);
}

/** Where the game goes at a table. */
export interface Layout {
	/** Whether it goes centered over the plaza, or under the strip along the top. */
	readonly centered: boolean;
	/** How wide it goes centered, rim included, in CSS pixels; on top, its column's width. */
	readonly width: number;
}

export interface Centered {
	/** A store's subscribe: calls `run` with where the game goes, now and on changes. */
	subscribe(run: (layout: Layout) => void): () => void;
	readonly layout: Layout;
}

/** Follows the page's shape for as long as the page lives, telling only when the layout changes. */
export function followCentered(viewport: Viewport): Centered {
	const now = (): Layout => {
		const centered = centersGame(viewport.innerWidth, viewport.innerHeight);
		return { centered, width: centered ? gameWidth(viewport.innerWidth) : COLUMN_WIDTH };
	};
	let layout = now();
	const runs = new Set<(layout: Layout) => void>();
	viewport.addEventListener('resize', () => {
		const next = now();
		if (next.centered === layout.centered && next.width === layout.width) return;
		layout = next;
		for (const run of [...runs]) run(layout);
	});
	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: Layout): void => run(value);
			runs.add(entry);
			entry(layout);
			return () => {
				runs.delete(entry);
			};
		},
		get layout() {
			return layout;
		},
	};
}
