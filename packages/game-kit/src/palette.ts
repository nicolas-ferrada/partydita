// The theme's colors under the names game-kit's pieces, its canvases and the games use, from `ui`'s
// theme, which holds every value: none lives here. The theme hands each to the games as a custom
// property (`--kit-<name>`, `Theme.svelte`), and the pieces drawn on a canvas read them here.
import { ACCENT, BOKEH, COLOR, PROP, rgbOf } from '@partydita/ui/theme';

export { PROP, rgbOf };

export const PALETTE = {
	...ACCENT,
	/** The sky's top and foot, which a game's background runs between. */
	top: COLOR.skyTop,
	bottom: COLOR.skyBottom,
	/** Dark words on the bright colors. */
	ink: COLOR.ink,
	/** Quieter words. */
	muted: COLOR.muted,
	/** A lesser button's words, which read on the sky all the way down, as a filled one's don't. */
	pinkWords: COLOR.text,
} as const;

export type PaletteColor = keyof typeof PALETTE;

/** The bokeh's soft circles, in the order the background's bubbles cycle them. */
export const BOKEH_COLORS = BOKEH.colors;

/** Confetti's colors. */
export const CONFETTI_COLORS = [
	PALETTE.pink,
	PALETTE.yellow,
	PALETTE.mint,
	PALETTE.sky,
	PALETTE.lilac,
] as const;
