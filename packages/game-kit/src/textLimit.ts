// A field's longest length, counted as the server counts it: in UTF-16 code units, as a string's
// `length` and an input's `maxlength` do, so "ñ" is one and most emoji are two. A text cut to it
// ends on a whole character as the reader sees one, so that a letter never loses its accent and an
// emoji never breaks in two.

// Where the browser has no segmenter, as Firefox before 125, the cut keeps whole code points.
const graphemes =
	typeof Intl.Segmenter === 'function'
		? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
		: undefined;

function* charactersOf(text: string): Iterable<string> {
	if (graphemes) for (const { segment } of graphemes.segment(text)) yield segment;
	else yield* text;
}

/** The longest start of `text` at most `max` code units long that ends on a whole character. */
export function fitText(text: string, max: number): string {
	if (text.length <= max) return text;
	let end = 0;
	for (const character of charactersOf(text)) {
		if (end + character.length > max) break;
		end += character.length;
	}
	return text.slice(0, end);
}
