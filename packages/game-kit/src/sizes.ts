// The theme's sizes a game computes with, in CSS pixels, from `ui`'s theme, which holds every value:
// none lives here. A game's stylesheet reads a size from its custom property (`--ui-size-<piece>`);
// these are for what a game works out in its script, as rows that slide by their height.
import { SIZE } from '@partydita/ui/theme';

export const SIZES = {
	/** A group's row's least height. */
	row: SIZE.row,
} as const;
