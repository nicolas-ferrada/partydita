// How an action game's stage (`ActionStage`) lays out in the place its game gives it: a square, as
// big as the place allows, and a slot along one of its sides for what the game shows beside its
// play, as a strip of hearts. The slot goes under the square in a place taller than wide, and beside
// it otherwise, as a phone turned sideways or a computer: either way, the one that leaves the square
// bigger. But never beside it on a phone held upright, however little height its browser leaves the
// place: there the square stays in the middle of the screen, rather than small and to one side.
import { SIZE, SPACE } from '@partydita/ui/theme';
import { lowAndWide } from './place';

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
 * Under this, in CSS pixels, a place that isn't much wider than tall is a phone's held upright, whose
 * screen is never as wide.
 */
const UPRIGHT_UNDER = 480;

/** Where the slot goes in a place `width` by `height` CSS pixels. */
export function sideAt(width: number, height: number): SideAt {
	if (height > width) return 'below';
	return width >= UPRIGHT_UNDER || lowAndWide({ width, height }) ? 'beside' : 'below';
}

/**
 * The stage in a place `width` by `height` CSS pixels, its slot `slot` thick, none for 0, and `gap`
 * from the square.
 */
export function stageLayout(width: number, height: number, slot: number, gap: number): StageLayout {
	const room = slot > 0 ? slot + gap : 0;
	const side = sideAt(width, height);
	const size = side === 'below' ? Math.min(width, height - room) : Math.min(height, width - room);
	return { side, size: Math.max(0, Math.floor(size)) };
}
