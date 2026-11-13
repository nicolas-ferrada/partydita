// The strip's shape at a game's table, which the plaza frames the table for: a column at the left of
// a computer's screen, beside the game, which has the screen's height already, whatever the game
// needs; and along the top anywhere else, as on a phone, where it shrinks to a slim band while the
// game needs the screen's height or the player types in it, and grows back as it lets go.
import type { StripShape } from '@partydita/plaza';
import type { Layout } from '@partydita/ui';

/**
 * The strip's shape where the page is laid out as `layout`, and whether the game needs the height
 * now, or the player types in it.
 */
export function stripShape(layout: Layout, needsHeight: boolean): StripShape {
	if (layout === 'computer') return { kind: 'column' };
	return needsHeight ? { kind: 'band' } : { kind: 'wide' };
}
