// When the Zapping asks for the screen's height (`claimHeight`), which on a phone shrinks the strip to
// its band: from the first spin to its podium, through every round, whatever its game asks, and the
// standings between them, as one ask, so that the strip doesn't grow back for the few seconds between
// rounds and shrink again in the next, and twelve players' standings fit under it. A round's game
// asks its own way too, and either ask holds the band. It lets go on the podium.
import type { ShuffleGame } from '@partydita/protocol';

/** Whether the screen needs the height while it shows `game`: every phase of the match but its end. */
export function needsHeight(game: ShuffleGame | null): boolean {
	return game?.phase === 'spin' || game?.phase === 'round' || game?.phase === 'standings';
}
