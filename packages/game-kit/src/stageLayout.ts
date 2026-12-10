// How an action game's stage (`ActionStage`) lays out in the place its game gives it: a square, as
// big as the place allows, and a slot along one of its sides for what the game shows beside its
// play, as a strip of hearts. The slot goes under the square in a place taller than wide, as an
// upright phone, and beside it otherwise, as a phone turned sideways or a computer: either way, the
// one that leaves the square bigger.
import { SIZE, SPACE } from '@partydita/ui/theme';

/** How thick the slot is when the game doesn't say, in CSS pixels: a finger's target. */
export const SIDE_SLOT = SIZE.touch;

/** How far the slot is from the square, in CSS pixels. */
export const SIDE_GAP = SPACE[1];

/** Where the slot goes: under the square, or beside it, at its right. */
export type SideAt = 'below' | 'beside';

export interface StageLayout {
	readonly side: SideAt;
	/** The square's side, in whole CSS pixels. */
	readonly size: number;
}

/**
 * The stage in a place `width` by `height` CSS pixels, its slot `slot` thick, none for 0, and `gap`
 * from the square.
 */
export function stageLayout(width: number, height: number, slot: number, gap: number): StageLayout {
	const room = slot > 0 ? slot + gap : 0;
	const side: SideAt = height > width ? 'below' : 'beside';
	const size = side === 'below' ? Math.min(width, height - room) : Math.min(height, width - room);
	return { side, size: Math.max(0, Math.floor(size)) };
}
