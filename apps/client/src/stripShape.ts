// The strip's shape at a game's table, which the plaza frames the table for: beside the game where
// it goes centered over the plaza, as on a computer, which has the screen's height already, whatever
// the game needs; and along the top anywhere else, as on a phone, where it shrinks to a slim band
// while the game needs the screen's height, and grows back as it lets go.
import type { StripShape } from '@partydita/plaza';
import type { Layout } from './centered';

/** The strip's shape where the game goes as `layout` says, and whether it needs the height now. */
export function stripShape(layout: Layout, needsHeight: boolean): StripShape {
	if (layout.centered) return { kind: 'beside', column: layout.width };
	return needsHeight ? { kind: 'band' } : { kind: 'wide' };
}
