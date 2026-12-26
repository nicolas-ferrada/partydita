// How the strip of faces lines up in the stage's slot: in one row under the square where they all
// fit, closer together if they need to, so that the square keeps the height a second row would take,
// and in two where they don't, or beside the square, where a phone turned sideways has little height.
import type { HeartStrip } from './hearts';

/** A face's size in the strip, in CSS pixels. */
export const FACE = 24;
/** A heart's, or a tally's mark's, under a face. */
export const PIP = 7;
/** How far one heart is from the next. */
export const HEART_GAP = 1;
/** How far one mark of a tally is from the next. */
export const MARK_GAP = 2;
/** How thick a row of faces over their hearts is. */
export const ROW = 44;
/** How far one player is from the next, where there's room. */
export const GAP = 12;
/**
 * The closest they go: there, a face's total, over its corner, still clears its neighbor's verdict.
 */
export const CLOSEST_GAP = 3;
/** What a line under the square keeps clear at each end, for the first face's total, past its corner. */
const END = 4;
/** The most players in one line beside the square. */
const MOST_BESIDE = 6;

/** The strip in its slot. */
export interface StripRows {
	/** How many lines of faces: rows under the square, columns beside it. */
	readonly lines: 1 | 2;
	/** How far one player is from the next along a line, in CSS pixels. */
	readonly gap: number;
}

/** How wide a player's face over its hearts, or its tally, is, in CSS pixels. */
function widthOf(strip: Exclude<HeartStrip, { mode: 'duo' }>): number {
	const row = (count: number, gap: number) => count * PIP + Math.max(0, count - 1) * gap;
	const marks =
		strip.mode === 'last'
			? row(strip.max, HEART_GAP)
			: row(Math.max(0, ...strip.rows.map(({ verdicts }) => verdicts.length)), MARK_GAP);
	return Math.max(FACE, marks);
}

/** The strip in a slot `long` CSS pixels long, under the square or beside it. */
export function stripRows(strip: HeartStrip, at: 'below' | 'beside', long: number): StripRows {
	if (strip.mode === 'duo') return { lines: 1, gap: GAP };
	const count = strip.rows.length;
	if (at === 'beside') return { lines: count > MOST_BESIDE ? 2 : 1, gap: GAP };
	if (count < 2) return { lines: 1, gap: GAP };
	const gap = Math.floor((long - 2 * END - count * widthOf(strip)) / (count - 1));
	return gap < CLOSEST_GAP ? { lines: 2, gap: GAP } : { lines: 1, gap: Math.min(GAP, gap) };
}
