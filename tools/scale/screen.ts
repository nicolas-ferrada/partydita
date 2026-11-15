// Finds what in a component's styles reads the screen's size where the interface's is meant. On a big
// computer's screen, the page's zoom draws the interface a quarter bigger (`apps/client/src/
// pageLayout.ts`), and lays it out as a smaller screen's, but two things still read the screen's own:
// - a length in the viewport's units, which the zoom grows with the rest, so that `100vh` reaches
//   past the screen's foot: the interface divides it by the page's scale (`/ var(--ui-scale)`) on
//   its line;
// - a media query on the page's width or height, which the browser answers for the screen: one at
//   or past the least a big screen lays out as would answer otherwise than for the interface's.

// A length in the viewport's units, standing alone: not a longer name's, as a class's.
const VIEWPORT = /(?<![\w-])\d*\.?\d+(?:[dsl]?v[wh]|v[ib]|vmin|vmax)(?![\w-])/g;
const SCALED = /\/\s*var\(\s*--ui-scale\s*\)/;
// A media query's least or most width or height, in CSS pixels.
const QUERY = /\((min|max)-(width|height)\s*:\s*(\d+(?:\.\d+)?)px\s*\)/g;

/** What reads the screen's size: the line it's on, from 1, and what. */
export interface ScreenRead {
	readonly line: number;
	readonly text: string;
}

/**
 * Each length in the viewport's units in `source` that its line doesn't divide by the scale. One a
 * feature query asks about (`@supports`) lays nothing out.
 */
export function unscaledViewportUnits(source: string): ScreenRead[] {
	return source
		.split('\n')
		.flatMap((text, i) =>
			[...(text.includes('@supports') ? [] : text.matchAll(VIEWPORT))]
				.filter((match) => !SCALED.test(text.slice(match.index + match[0].length)))
				.map((match) => ({ line: i + 1, text: match[0] })),
		);
}

/**
 * Each media query in `source` on a width or a height of `least` or past it: the least a big
 * screen's interface lays out as, under which it answers alike for the screen and the interface.
 */
export function queriesPast(
	source: string,
	least: { readonly width: number; readonly height: number },
): ScreenRead[] {
	return source
		.split('\n')
		.flatMap((text, i) =>
			text.includes('@media')
				? [...text.matchAll(QUERY)]
						.filter(([, , side, px]) => Number(px) >= least[side as 'width' | 'height'])
						.map((match) => ({ line: i + 1, text: match[0] }))
				: [],
		);
}
