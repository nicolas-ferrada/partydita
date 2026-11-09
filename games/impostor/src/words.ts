// How the Impostor writes what the view says, as the production client does: each player's clues
// this round, a missed turn included.
import type { ImpostorView } from '@partydita/protocol';

/** A player's clues this round, in order: each one's words, or null for a turn that gave none. */
export function cluesOf(view: Pick<ImpostorView, 'clues'>, id: string): readonly (string | null)[] {
	return view.clues.filter((clue) => clue.by === id).map((clue) => clue.text);
}

/** A player's clues this round on one line, "Red · Sweet", a missed one as `noClue` says it. */
export function cluesLine(view: Pick<ImpostorView, 'clues'>, id: string, noClue: string): string {
	return cluesOf(view, id)
		.map((text) => text ?? noClue)
		.join(' · ');
}
