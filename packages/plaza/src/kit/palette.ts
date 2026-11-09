// The plaza's palette: the ink of every outline and the bright colors its props share. The client's
// entry loads it without the plaza, for the table's rim, so it imports nothing.

/** The ink of the outlines, and of the dark details drawn in it. */
export const INK = '#1D1440';

export const P = {
	pink: '#FF5DA2',
	orange: '#FF9F5B',
	yellow: '#FFD166',
	mint: '#06D6A0',
	sky: '#4CC9F0',
	lilac: '#B388FF',
	red: '#F23A4E',
	wood: '#C98042',
	terra: '#D9653B',
	dark: '#2A1A5C',
	speaker: '#2B2347',
	stone: '#EADBC8',
} as const;

/** The six bright colors that props cycle through. */
export const BRIGHT = [P.pink, P.yellow, P.mint, P.sky, P.orange, P.lilac] as const;
