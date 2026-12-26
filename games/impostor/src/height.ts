// When the Impostor asks for the screen's height (`claimHeight`), which on a phone shrinks the strip
// to its band: from the first clue to the vote's close, through the discussion, as one ask, so that
// the field, "Ready to vote" and a full table's choices fit under it, and the strip never grows and
// shrinks between one and the next. It lets go at the vote's result, where the round's moment plays.
import type { ImpostorGame } from '@partydita/protocol';

/** Whether the screen needs the height while it shows `game`. */
export function needsHeight(game: ImpostorGame | null): boolean {
	return game?.phase === 'clues' || game?.phase === 'discussion' || game?.phase === 'vote';
}
