// Hidden Word's own icons, as the production client draws them: the turn order's, and the mark of a
// word got among those played. Material Icons' round set (https://fonts.google.com/icons), from
// the @material-design-icons/svg package, version 0.14.15, under its license in
// material-icons-license.txt beside this file.
import type { IconShape } from '@partydita/game-kit';

const shape = (d: string): IconShape => ({ d });

/**
 * The icons the turn order draws, between two seats and under who comes next, and the game's end,
 * by each word someone got.
 */
export const ICONS = {
	check: shape(
		'M9 16.17 5.53 12.7a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 1 0-1.41-1.41L9 16.17z',
	),
	chevronRight: shape(
		'M9.29 6.71a.996.996 0 0 0 0 1.41L13.17 12l-3.88 3.88a.996.996 0 1 0 1.41 1.41l4.59-4.59a.996.996 0 0 0 0-1.41L10.7 6.7c-.38-.38-1.02-.38-1.41.01z',
	),
	dropUp: shape(
		'M8.71 12.29 11.3 9.7a.996.996 0 0 1 1.41 0l2.59 2.59c.63.63.18 1.71-.71 1.71H9.41c-.89 0-1.33-1.08-.7-1.71z',
	),
} as const satisfies Readonly<Record<string, IconShape>>;
