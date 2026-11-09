// The word as the production client's board draws it: its cells grouped into words on its spaces,
// so a line never breaks inside one, each a tile, hidden or uncovered, or a separator with no tile,
// as a hyphen or an apostrophe. A cell is a tile where it's a letter or hidden, so no set of
// separators is copied here. The tiles shrink so that the longest word fits the board's width.

/** A cell as the board draws it, by its place on the board. */
export interface BoardCell {
	readonly index: number;
	/**
	 * A tile still hidden, one with a letter the player typed in it while risking the word, one
	 * uncovered, or a separator, shown from the start with no tile.
	 */
	readonly kind: 'hidden' | 'typed' | 'shown' | 'separator';
	/** What it shows, uppercase, as the server shows it, its accents kept; empty while hidden. */
	readonly text: string;
}

const LETTER = /\p{L}/u;

/** Whether a cell is one of the word's tiles: hidden, or a letter. */
const isTile = (cell: string | null): boolean => cell === null || LETTER.test(cell);

/** The word's tiles: its letters, hidden or not, which a word risked must number. */
export function tilesOf(board: readonly (string | null)[]): number {
	return board.filter(isTile).length;
}

/**
 * The board's words, split on its spaces, which aren't drawn, each a row of cells, with the letters
 * `typed` in its hidden tiles, in order.
 */
export function boardWords(
	board: readonly (string | null)[],
	typed: readonly string[],
): readonly (readonly BoardCell[])[] {
	const words: BoardCell[][] = [[]];
	let next = 0;
	board.forEach((cell, index) => {
		if (cell === ' ') {
			words.push([]);
			return;
		}
		let drawn: BoardCell;
		if (cell === null) {
			const letter = typed[next++];
			drawn =
				letter === undefined
					? { index, kind: 'hidden', text: '' }
					: { index, kind: 'typed', text: letter.toUpperCase() };
		} else {
			drawn = { index, kind: isTile(cell) ? 'shown' : 'separator', text: cell };
		}
		words[words.length - 1]?.push(drawn);
	});
	return words.filter((word) => word.length > 0);
}

/** The space between two tiles of a word, in CSS pixels. */
export const TILE_GAP = 4;
/** The smallest and the largest a tile is, in CSS pixels. */
const SMALLEST = 12;
const LARGEST = 44;

/** A tile's width, in CSS pixels, so that the board's longest word fits `width`. */
export function tileSize(width: number, board: readonly (string | null)[]): number {
	const longest = Math.max(1, ...boardWords(board, []).map((word) => word.length));
	return Math.min(LARGEST, Math.max(SMALLEST, (width - TILE_GAP * (longest - 1)) / longest));
}
