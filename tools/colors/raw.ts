// Finds the colors a component writes as they are, rather than reading them from the theme's custom
// properties (`packages/ui/src/theme.ts`): a hex color, or an rgb(), rgba(), hsl() or hsla() color
// with its numbers written in. `rgb(var(--ui-ink-rgb) / 14%)` reads the theme, and isn't one.

// A hex color's three, four, six or eight digits, standing alone: not an HTML entity's (&#123;),
// and not a longer name's, as Svelte's {#each}.
const HEX = /(?<![\w&])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/gi;
const FUNCTION = /\b(?:rgba?|hsla?)\(\s*[\d.]/gi;

/** A color written as it is: the line it's on, from 1, and how it starts. */
export interface RawColor {
	readonly line: number;
	readonly text: string;
}

/** Every color `source` writes as it is, in its order. */
export function rawColors(source: string): RawColor[] {
	return source
		.split('\n')
		.flatMap((text, i) =>
			[...text.matchAll(HEX), ...text.matchAll(FUNCTION)]
				.sort((a, b) => a.index - b.index)
				.map((match) => ({ line: i + 1, text: match[0] })),
		);
}
