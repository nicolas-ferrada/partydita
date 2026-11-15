// Where the 3D plaza's camera looks while "Your character" shows: on a computer, in close on the
// player, clear of the panel at the screen's right that the step shows in (ui's Sheet), so that they
// see each pick on their avatar beside it; on a phone, where the sheet pushes the plaza into a box
// that frames the table, as it does for any sheet. Worked out from the theme's sizes, which place the
// panel.
import type { Layout } from '@partydita/ui';
import { SIZE } from '@partydita/ui/theme';

/**
 * The CSS pixels at the plaza's right that the camera in close on the player keeps them clear of,
 * while "Your character" `shows` in `layout`: the panel and its gap from the screen's edge on a
 * computer; or null, for the camera to stay as it is.
 */
export function characterCover(layout: Layout, shows: boolean): number | null {
	return shows && layout === 'computer' ? SIZE.sheetWidth + SIZE.inset.computer : null;
}
