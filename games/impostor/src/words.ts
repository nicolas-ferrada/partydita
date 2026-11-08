// How the Impostor writes what the view says, as the production client does: each player's clues
// this round, a missed turn included, and a list of names.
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

/** Names as a sentence lists them: "Ana, Beto and Caro", with the language's `and`. */
export function namesList(names: readonly string[], and: string): string {
	if (names.length < 2) return names.join('');
	return `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1) ?? ''}`;
}
