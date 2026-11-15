// How much of the plaza's left a title screen's card covers, as the entry's and "Before you play"'s:
// on a computer, the card stands at the screen's left (ui's Sheet, `titleCard`), and the plaza's
// camera keeps the player clear of it, at its right; on a phone, it's a sheet at the foot, which the
// plaza's box clears instead. Worked out from the theme's sizes, which place the card.
import type { Layout } from '@partydita/ui';
import { SIZE } from '@partydita/ui/theme';

/** The CSS pixels at the plaza's left that a title card covers in `layout`, while one `shows`. */
export function titleCardCover(layout: Layout, shows: boolean): number {
	return shows && layout === 'computer' ? SIZE.titleCardSide + SIZE.titleCard : 0;
}
