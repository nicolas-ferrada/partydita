// Hidden Word's own icons, as the production client draws them: the turn order's, the key that
// erases a letter of the word risked, and the mark of a word got among those played. Material
// Icons' round set, and its outlined one for the key (https://fonts.google.com/icons), from the
// @material-design-icons/svg package, version 0.14.15, under its license in
// material-icons-license.txt beside this file.
import type { IconShape } from '@partydita/game-kit';

const shape = (d: string): IconShape => ({ d });

/**
 * The icons the turn order draws, between two seats and under who comes next, the keys', and the
 * game's end's, by each word someone got.
 */
export const ICONS = {
	check: shape(
		'M9 16.17 5.53 12.7a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 1 0-1.41-1.41L9 16.17z',
	),
	chevronRight: shape(
		'M9.29 6.71a.996.996 0 0 0 0 1.41L13.17 12l-3.88 3.88a.996.996 0 1 0 1.41 1.41l4.59-4.59a.996.996 0 0 0 0-1.41L10.7 6.7c-.38-.38-1.02-.38-1.41.01z',
	),
	backspace: shape(
		'M22 3H7c-.69 0-1.23.35-1.59.88L0 12l5.41 8.11c.36.53.9.89 1.59.89h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H7.07L2.4 12l4.66-7H22v14zm-11.59-2L14 13.41 17.59 17 19 15.59 15.41 12 19 8.41 17.59 7 14 10.59 10.41 7 9 8.41 12.59 12 9 15.59z',
	),
	dropUp: shape(
		'M8.71 12.29 11.3 9.7a.996.996 0 0 1 1.41 0l2.59 2.59c.63.63.18 1.71-.71 1.71H9.41c-.89 0-1.33-1.08-.7-1.71z',
	),
} as const satisfies Readonly<Record<string, IconShape>>;
