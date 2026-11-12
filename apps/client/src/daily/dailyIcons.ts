// The icons the Daily Trivia draws besides game-kit's, as the production client draws them: Material
// Icons (https://fonts.google.com/icons), from the @material-design-icons/svg package, version
// 0.14.15, under its license in material-icons-license.txt beside this file. Each is the path of a
// 24-unit square, filled, from the round set.

/** play_arrow: "Play". */
export const PLAY_ICON =
	'M8 6.82v10.36c0 .79.87 1.27 1.54.84l8.14-5.18a1 1 0 0 0 0-1.69L9.54 5.98A.998.998 0 0 0 8 6.82z';

/** content_copy: "Copy", under the result. */
export const COPY_ICON =
	'M15 20H5V7c0-.55-.45-1-1-1s-1 .45-1 1v13c0 1.1.9 2 2 2h10c.55 0 1-.45 1-1s-.45-1-1-1zm5-4V4c0-1.1-.9-2-2-2H9c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h9c1.1 0 2-.9 2-2zm-2 0H9V4h9v12z';

// The grid's marks, the same as game-kit's, which the result's questions take too: the grid is on
// the card, which comes with the entry, and game-kit's would bring its whole set of icons into the
// entry with them.

/** check: a question right. */
export const CHECK_ICON =
	'M9 16.17 5.53 12.7a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 1 0-1.41-1.41L9 16.17z';

/** close: a question wrong. */
export const CLOSE_ICON =
	'M18.3 5.71a.996.996 0 0 0-1.41 0L12 10.59 7.11 5.7A.996.996 0 1 0 5.7 7.11L10.59 12 5.7 16.89a.996.996 0 1 0 1.41 1.41L12 13.41l4.89 4.89a.996.996 0 1 0 1.41-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z';
