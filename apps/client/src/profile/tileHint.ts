// Which tile's hint shows under a card's achievements: one at a time, and the press that showed it
// hides it again.

/** The achievement whose hint shows after a press on `pressed`'s tile, or null for none. */
export function hintAfterPress(shown: string | null, pressed: string): string | null {
	return shown === pressed ? null : pressed;
}
