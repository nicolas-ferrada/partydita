// The production client's palette, which every game's screen and lobby draw in. One source: the
// theme hands each color to the pieces as a custom property (`--kit-<name>`), and the pieces drawn
// on a canvas read them here.

export const PALETTE = {
	/** The background's top, and the ink on the bright colors. */
	top: '#1D1440',
	/** The background's foot, and the lobby's start bar. */
	bottom: '#2C1A55',
	/** The main action, a choice picked, a highlight. */
	pink: '#FF5DA2',
	/**
	 * A lesser button's words, lighter than the pink its fills take, so that they read on a panel
	 * and in the player's own highlight, a bubble behind them too: the pink itself comes short of
	 * 4.5:1 there.
	 */
	pinkWords: '#FF9AC6',
	/** The word, the urgent timer, the verdict, a gain, a tip, first place. */
	yellow: '#FFD166',
	/** An accent, and the right answer. */
	mint: '#06D6A0',
	/** The player's wrong answer. */
	coral: '#FF6B6B',
	/**
	 * The plaza's red, which the production client's palette has none of: 21's tile, as its concept
	 * draws it, a playing card's hearts and diamonds, and a scene's cherries. A shade deeper than the
	 * plaza's own, so that a card's rank reads on its white.
	 */
	red: '#D9263E',
	sky: '#4CC9F0',
	lilac: '#B388FF',
	orange: '#FF9F5B',
	/** Dark text on the bright colors. */
	ink: '#1D1440',
	/** The lobby's quieter words. */
	muted: '#B9AEDC',
	/** A lobby's refusal, floating on the screen. */
	note: '#301C5E',
	// The Material tones the production client's controls take from its pink, on a dark screen.
	/** A segment picked. */
	picked: '#5A3F48',
	onPicked: '#FFD9E3',
	/** A control's own text, and its dimmed look while it can't be used. */
	onSurface: '#EFDFE2',
	/** A field's hint, a quiet icon, a question's words. */
	onSurfaceVariant: '#D5C2C6',
	/** What a field says is wrong with it. */
	error: '#FFB4AB',
	/** A segment's border, a switch's off border. */
	outline: '#9E8C90',
	/** A chip's border. */
	outlineVariant: '#514347',
	/** What a switch holds while on. */
	onPink: '#541D33',
	/** A sheet from the foot of the screen. */
	sheet: '#22191C',
	/** A list that drops from a control. */
	menu: '#261D20',
	/** A question over the screen. */
	dialog: '#31282A',
	/** A switch's track while off. */
	track: '#3C3235',
} as const;

export type PaletteColor = keyof typeof PALETTE;

/**
 * The colors of the props a card's scene paints that the palette has none for, as the plaza paints
 * them (`card.ts`). Here rather than with the cards, so that a game's screen can paint them too: a
 * game's chunk that imports the card's module splits what it shares with the entry out of it, and
 * the entry grows.
 */
export const PROP = {
	/** The tables' wood: a signpost's post, a paddle's handle. */
	wood: '#C98042',
	/** A letter tile's face. */
	cream: '#FFF6E8',
} as const;

/** The accents, in the order the production client cycles them, as the background's bubbles do. */
export const ACCENTS = [
	PALETTE.pink,
	PALETTE.yellow,
	PALETTE.mint,
	PALETTE.sky,
	PALETTE.lilac,
	PALETTE.orange,
] as const;

/** Confetti's colors. */
export const CONFETTI_COLORS = [
	PALETTE.pink,
	PALETTE.yellow,
	PALETTE.mint,
	PALETTE.sky,
	PALETTE.lilac,
] as const;

/**
 * A color's red, green and blue, as `rgb(var(--kit-<name>-rgb) / 22%)` reads them, since Safari on
 * an old iPhone mixes no colors in CSS.
 */
export function rgbOf(hex: string): string {
	const value = Number.parseInt(hex.slice(1), 16);
	return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
}
