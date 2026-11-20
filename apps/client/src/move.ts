// How long the views take to move into each other, in milliseconds: the plaza shrinking to a
// table's strip and growing back, for the plaza view or the end-of-round moment, with the bar and
// the table's panel moving along. About as long as the plaza's camera takes to move. The page's
// styles read it as `--move-length`, the plaza moves its picture on it, and the moment counts on it
// to end in time. With less motion, the views change at once instead, as the camera cuts.
export const MOVE_MS = 700;

/**
 * How the views move into each other: quick off the mark and settling gently, as the camera's
 * blend does. The page's styles read it as `--move-ease`, and a move made from the script takes it
 * too, the plaza's picture's among them, so that it keeps pace with them.
 */
export const MOVE_EASE = 'cubic-bezier(0.3, 0, 0.15, 1)';
