// Finds what in a component's styles reads the screen's size where the interface's is meant. On a big
// computer's screen, and wherever the player makes the interface bigger, the page's zoom draws it
// bigger (`apps/client/src/pageLayout.ts`), and lays it out as a smaller screen's, but two things
// still read the screen's own:
// - a length in the viewport's units, which the zoom grows with the rest, so that `100vh` reaches
//   past the screen's foot: the interface divides it by the page's scale (`/ var(--ui-scale)`) on
//   its line;
// - a media query on the page's width or height, which the browser answers for the screen: made
//   bigger, the page lays out at any size down to the least it's made for, so any one of them would
//   answer otherwise than for the interface's. The page's root says how short it lays out instead
//   (`data-short`), at the heights the page's layout lists.

// A length in the viewport's units, standing alone: not a longer name's, as a class's.
const VIEWPORT = /(?<![\w-])\d*\.?\d+(?:[dsl]?v[wh]|v[ib]|vmin|vmax)(?![\w-])/g;
const SCALED = /\/\s*var\(\s*--ui-scale\s*\)/;
// A media query's least or most width or height, in CSS pixels.
const QUERY = /\((min|max)-(width|height)\s*:\s*(\d+(?:\.\d+)?)px\s*\)/g;
// A height the page's root is asked whether the page lays out at or under.
const SHORT = /data-short~=['"]?(\d+)['"]?\]/g;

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

/** Each media query in `source` on a width or a height. */
export function sizeQueries(source: string): ScreenRead[] {
	return source
		.split('\n')
		.flatMap((text, i) =>
			text.includes('@media')
				? [...text.matchAll(QUERY)].map((match) => ({ line: i + 1, text: match[0] }))
				: [],
		);
}

/** Each height `source` asks the page's root whether the page lays out at or under, as written. */
export function shortHeights(source: string): ScreenRead[] {
	return source
		.split('\n')
		.flatMap((text, i) =>
			[...text.matchAll(SHORT)].map((match) => ({ line: i + 1, text: match[1] ?? '' })),
		);
}
