// Where the card after a game stands, from the page's layout: at a computer's table, at the foot of
// the screen's left side, which holds no control of the table's, over the plaza's column where it
// shows beside the table, or else over the margin the table's column leaves there, as the table takes
// the whole screen; and everywhere else, at the top of the screen, where a phone's strip is.
import type { Layout } from '@partydita/ui';

/** The screen's top, the plaza's column at a computer's table, or the margin beside its column. */
export type AfterGamePlace = 'top' | 'column' | 'margin';

/**
 * Where the card stands in `layout`, with the player `atTable` or not, and the 3D plaza `beside`
 * the table or not.
 */
export function afterGamePlace(layout: Layout, atTable: boolean, beside: boolean): AfterGamePlace {
	if (layout !== 'computer' || !atTable) return 'top';
	return beside ? 'column' : 'margin';
}
