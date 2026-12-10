// The plaza's palette: the ink of every outline and the bright colors its props share. It lives
// under the plaza, as the characters' colors drawn from it do (`characterColors.ts`), so that a
// character's flat drawing, which the games draw too, reads them where the plaza is out of reach.
// The client's entry loads it without the plaza, for the table's rim, so it imports nothing.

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
	// The deeper colors among the plaza's own: the houses' trims, the stage's curtain and the lawns.
	blue: '#3A86FF',
	teal: '#2EC4B6',
	violet: '#7B4FD8',
	magenta: '#D6338A',
	grass: '#4DBB7F',
} as const;

/** The six bright colors that props cycle through. */
export const BRIGHT = [P.pink, P.yellow, P.mint, P.sky, P.orange, P.lilac] as const;
