// When Rate asks for the screen's height (`claimHeight`), which on a phone shrinks the strip to its
// band: through the round's writing, each but's rating and each reveal, whose field, numbers and
// guess tiles need it, and for everyone, since one who watches sees the same reveal. It lets go at
// the round's result and the game's end, where the strip's cues and the round's moment play. One
// ask from the writing to the last reveal, so that the strip never grows and shrinks between a but's
// rating and its reveal, a few seconds apart.
import type { RateGame } from '@partydita/protocol';

/** Whether the screen needs the height while it shows `game`. */
export function needsHeight(game: RateGame | null): boolean {
	return game?.phase === 'writing' || game?.phase === 'rating' || game?.phase === 'reveal';
}
