// How the Impostor writes what the view says, as the production client does: each player's clues
// this round, a missed turn included, and where a player's card in the clues has none to show yet,
// whether it's their turn or theirs is still to come.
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

/**
 * What a player's card says in the clues besides their clues: that they're writing one, while it's
 * their turn, or that they wait for their turn, while they've given none this round and have a turn
 * in it; else nothing.
 */
export type ClueWait = 'writing' | 'waiting' | null;

/**
 * Whether a player's turn came this round, as the view has the turns: it's theirs now, or they gave
 * a clue, or missed one. From then to the round's end is the moment of the tip over their field.
 */
export function turnCame(view: Pick<ImpostorView, 'clues' | 'currentTurn'>, id: string): boolean {
	return view.currentTurn === id || view.clues.some((clue) => clue.by === id);
}

/** What a player's card says in the clues besides their clues, as the view has the turns. */
export function clueWaitOf(
	view: Pick<ImpostorView, 'clues' | 'currentTurn' | 'order'>,
	id: string,
): ClueWait {
	if (view.currentTurn === id) return 'writing';
	if (view.order.includes(id) && !view.clues.some((clue) => clue.by === id)) return 'waiting';
	return null;
}
