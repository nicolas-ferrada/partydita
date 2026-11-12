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
	/** A lobby's refusal, floating on the screen. */
	note: COLOR.sheet,
	/** A lesser button's words, which read on the sky all the way down, as a filled one's don't. */
	pinkWords: COLOR.text,
	// The production client's Material tones, which its controls take, each as the nearest role of
	// the theme's until the controls take the theme's own look.
	/** A segment picked, and its words. */
	picked: COLOR.primary,
	onPicked: COLOR.ink,
	/** A control's own text, and its dimmed look while it can't be used. */
	onSurface: COLOR.text,
	/** A field's hint, a quiet icon, a question's words. */
	onSurfaceVariant: COLOR.muted,
	/** What a field says is wrong with it. */
	error: COLOR.dangerWords,
	/** A segment's border, a switch's off border. */
	outline: COLOR.border,
	/** A chip's border. */
	outlineVariant: COLOR.raised,
	/** What a switch holds while on. */
	onPink: COLOR.ink,
	/** A sheet from the foot of the screen. */
	sheet: COLOR.sheet,
	/** A list that drops from a control. */
	menu: COLOR.sheet,
	/** A question over the screen. */
	dialog: COLOR.sheet,
	/** A switch's track while off. */
	track: COLOR.raised,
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
