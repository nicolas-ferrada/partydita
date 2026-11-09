// The game's own keys, as the production client lays them out: a phone's QWERTY in the view's
// alphabet, so the room's language decides, never this app's (Ñ in Spanish, none in English), every
// key the same width and the shorter rows centered, as on a phone. And how each key looks, from the
// letters asked this word.

/** A phone's QWERTY rows, the Spanish Ñ where a phone has it. */
const QWERTY = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'] as const;

/**
 * The keys' rows: each of QWERTY's, keeping only the alphabet's letters, any letter of the alphabet
 * in no row at the end of the last, and no row left empty.
 */
export function qwertyRows(alphabet: string): readonly (readonly string[])[] {
	const letters = [...alphabet];
	const rows = QWERTY.map((row) => [...row].filter((letter) => letters.includes(letter)));
	const placed = QWERTY.join('');
	rows[rows.length - 1]?.push(...letters.filter((letter) => !placed.includes(letter)));
	return rows.filter((row) => row.length > 0);
}

/** Where a key sits in the keys' grid of half keys, its row and its first column from 1. */
export interface KeySpot {
	/** Its letter, lowercase, or null for the key that erases the last letter typed. */
	readonly letter: string | null;
	readonly row: number;
	readonly column: number;
	/** How many half keys it takes: two, and three for the erase key. */
	readonly span: number;
}

/** How wide a letter's key is, and the erase key, in half keys. */
const KEY = 2;
const ERASE = 3;

/**
 * The keys in a grid as wide as twice the longest row, so that a row of fewer keys centers on the
 * same grid, with the erase key at the end of the last row where it shows.
 */
export function keyGrid(
	alphabet: string,
	erase: boolean,
): { readonly columns: number; readonly keys: readonly KeySpot[] } {
	const rows = qwertyRows(alphabet);
	const columns = KEY * Math.max(1, ...rows.map((row) => row.length));
	const keys = rows.flatMap((letters, index) => {
		const row = index + 1;
		const last = index === rows.length - 1;
		const used = KEY * letters.length + (erase && last ? ERASE : 0);
		const start = 1 + Math.max(0, Math.floor((columns - used) / 2));
		const spots: KeySpot[] = letters.map((letter, at) => ({
			letter,
			row,
			column: start + KEY * at,
			span: KEY,
		}));
		if (erase && last) {
			spots.push({ letter: null, row, column: start + KEY * letters.length, span: ERASE });
		}
		return spots;
	});
	return { columns, keys };
}

/** A letter asked and in the word, asked and not in it, or not asked yet this word. */
export type KeyLook = 'hit' | 'miss' | 'free';

export function keyLook(
	letter: string,
	view: { readonly guessed: readonly string[]; readonly hits: readonly string[] },
): KeyLook {
	if (view.hits.includes(letter)) return 'hit';
	return view.guessed.includes(letter) ? 'miss' : 'free';
}
