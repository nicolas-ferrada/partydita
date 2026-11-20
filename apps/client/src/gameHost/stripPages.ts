// The host's strip of games, page by page, from the arrows at its ends where it scrolls sideways:
// which ends have more that way, and where a page takes it, so that it lands with a whole square
// clear of the arrow at each end, and never past its ends; and where it goes for a square that takes
// the focus to show clear of them.

/** How far the strip has scrolled, how wide what it scrolls is, and how wide what shows of it. */
export interface StripScroll {
	readonly left: number;
	readonly width: number;
	readonly client: number;
}

/** A square of the strip, from its start to its end, along what the strip scrolls. */
export interface Span {
	readonly start: number;
	readonly end: number;
}

/** Which way a page goes: toward the strip's start, or its end. */
export type Way = 'before' | 'after';

// Under this, in CSS pixels, the strip is at its end: a page drawn bigger or smaller scrolls in
// fractions of a pixel, and never quite reaches the last one.
const AT_END = 1;

/** Which ends of the strip have more to show that way: none where it doesn't scroll. */
export function moreOf({ left, width, client }: StripScroll): Record<Way, boolean> {
	return { before: left > AT_END, after: left + client < width - AT_END };
}

/**
 * Where a page toward `way` takes the strip: the first square past what shows whole between its
 * ends' arrows, each `inset` wide, comes whole to the other end, `inset` in from it, so that the
 * square cut by the arrow's end, and every square after it, comes in. Within the strip's ends, and
 * at least most of what shows where a square is wider than that.
 */
export function pageTo(
	way: Way,
	{ left, width, client }: StripScroll,
	squares: readonly Span[],
	inset: number,
): number {
	const last = Math.max(0, width - client);
	const within = (at: number): number => Math.min(last, Math.max(0, at));
	// What shows whole between the arrows, and the least a page goes.
	const from = left + inset;
	const to = left + client - inset;
	const least = Math.max(1, client - 2 * inset);
	if (way === 'after') {
		const next = squares.find((square) => square.end > to + AT_END);
		if (next === undefined) return last;
		const at = next.start - inset;
		return within(at > left + AT_END ? at : left + least);
	}
	// The last one, in a loop rather than findLast, which an old iPhone's Safari lacks.
	let next: Span | undefined;
	for (const square of squares) if (square.start < from - AT_END) next = square;
	if (next === undefined) return 0;
	const at = next.end + inset - client;
	return within(at < left - AT_END ? at : left - least);
}

/**
 * Where the strip goes for `square`, as it takes the focus, to show whole clear of the arrows' room
 * at each end, `inset` wide: where it is, if it shows so already, or else the nearest scroll that
 * shows it so, within the strip's ends. A browser brings a control that takes the focus into sight
 * clear of that room only where it's out of sight, and leaves one in sight under an arrow there.
 */
export function clearOfArrows(
	square: Span,
	{ left, width, client }: StripScroll,
	inset: number,
): number {
	const last = Math.max(0, width - client);
	const within = (at: number): number => Math.min(last, Math.max(0, at));
	if (square.start < left + inset - AT_END) return within(square.start - inset);
	if (square.end > left + client - inset + AT_END) return within(square.end + inset - client);
	return left;
}
