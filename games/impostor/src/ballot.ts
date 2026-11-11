// Who the player may vote for, whom the audience's vote on a ballot named, which ballot someone in
// the audience votes on, and how many point at each player, as the public view says them. The server
// counts the votes; this only reads what it sent.
import type { VoteQuestion } from '@partydita/game-kit';
import type { ImpostorReveal, ImpostorView } from '@partydita/protocol';
import { IMPOSTOR } from './lobby/options';
import type { Screen } from './screen';

/**
 * Whom the player may vote for: in a runoff its candidates, else every seated player, never
 * themselves. In the room's order.
 */
export function ballotOf(
	view: Pick<ImpostorView, 'players' | 'runoff' | 'candidates'>,
	you: string,
): readonly string[] {
	return view.players.filter(
		(id) =>
			id !== you && (!view.runoff || view.candidates === null || view.candidates.includes(id)),
	);
}

/**
 * Whom an option of a closed ballot names, as the room counts the audience's vote on it: by its
 * place among those the ballot offered, a runoff's candidates in their order, else every seated
 * player in the room's. Undefined where there's none there.
 */
export function ballotOptionOf(
	view: Pick<ImpostorView, 'players' | 'candidates'>,
	reveal: Pick<ImpostorReveal, 'runoff'>,
	index: number,
): string | undefined {
	const offered = reveal.runoff ? (view.candidates ?? view.players) : view.players;
	return index >= 0 ? offered[index] : undefined;
}

/**
 * The ballot someone in the audience votes on now, as their device keeps their vote on it
 * (`keptVote`): the round's vote or its runoff, told from the same one of another game by when it
 * closes. Null where they have none, as in any other phase, and for a member of the room.
 */
export function audienceBallotOf(
	screen: Pick<Screen, 'game' | 'inAudience' | 'deadline'>,
): VoteQuestion | null {
	const { game } = screen;
	if (!screen.inAudience || game?.phase !== 'vote') return null;
	return { game: IMPOSTOR, key: `${game.view.round}:${game.view.runoff}@${screen.deadline}` };
}

/** How many seated players point at each player, by the one pointed at: only those with any. */
export function suspicionsOn(
	view: Pick<ImpostorView, 'players' | 'suspicions'>,
): ReadonlyMap<string, number> {
	const counts = new Map<string, number>();
	for (const who of view.players) {
		const target = Object.prototype.hasOwnProperty.call(view.suspicions, who)
			? view.suspicions[who]
			: undefined;
		if (target !== undefined) counts.set(target, (counts.get(target) ?? 0) + 1);
	}
	return counts;
}

/** Whom the player points at, from the public view, or null. */
export function suspectOf(view: Pick<ImpostorView, 'suspicions'>, you: string): string | null {
	return Object.prototype.hasOwnProperty.call(view.suspicions, you)
		? (view.suspicions[you] ?? null)
		: null;
}
