// Where the 3D plaza's camera looks while a sheet about the player shows, as Emotes, "Your profile"
// and the Shop: in close on the player, where they see each gesture and each pick on their avatar;
// on a computer, clear of the panel at the screen's right that the sheet shows in (ui's Sheet), and
// on a phone held upright, in the box the sheet pushes the plaza into, which then frames the player
// rather than the table. Worked out from the theme's sizes, which place the panel.
import type { Layout } from '@partydita/ui';
import { SIZE } from '@partydita/ui/theme';

/**
 * The CSS pixels at the plaza's right that the camera in close on the player keeps them clear of,
 * while a sheet about them `shows` in `layout`: the panel and its gap from the screen's edge on a
 * computer; none on a phone whose plaza is `boxed` over the sheet, since nothing covers the box's
 * right; or null, for the camera to stay as it is, as under a phone's sheet turned sideways, which
 * comes over its veil.
 */
export function characterCover(layout: Layout, shows: boolean, boxed: boolean): number | null {
	if (!shows) return null;
	if (layout === 'computer') return SIZE.sheetWidth + SIZE.inset.computer;
	return boxed ? 0 : null;
}
