// When the ceremony asks for the screen's height (`claimHeight`), which on a phone shrinks the strip
// to its band, so that an award's card fits under it, with a quote, a long title or several winners:
// from the title card through the last award, as one ask, so that the strip doesn't shrink and grow
// back every few seconds. It lets go at the night's table, which scrolls as a list does.
import type { AwardsGame } from '@partydita/protocol';

/** Whether the screen needs the height while it shows `game`. */
export function needsHeight(game: AwardsGame | null): boolean {
	return game?.phase === 'intro' || game?.phase === 'award';
}
