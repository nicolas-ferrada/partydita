// What a but's reveal shows, read from the view alone: the but revealed, and everyone's guess on it
// as its tiles list them, the closest to its number first. The order is only how they're shown:
// every number is the view's.
import type { RateBut, RatedBut } from '@partydita/protocol';

/** A guess on the revealed but, as its tile shows it. */
export interface GuessTile {
	/** Who guessed: one who left and the audience's seat too. */
	readonly id: string;
	readonly guess: number;
	/** What the guess scored, as the view says, 0 where it says none. */
	readonly points: number;
}

/** The but on screen in a reveal, among those the round revealed, or null where it isn't there. */
export function revealedOf(view: {
	readonly current: RateBut;
	readonly rated: readonly RatedBut[];
}): RatedBut | null {
	return view.rated.find((but) => but.id === view.current.id) ?? null;
}

/**
 * Everyone's guess on `but`, the closest to its number first, as the production client lists them.
 * Those as close keep the room's order, `players`, then anyone else as the view has them, so that
 * every screen lists them alike.
 */
export function guessesOf(
	but: Pick<RatedBut, 'target' | 'guesses' | 'points'>,
	players: readonly string[],
): readonly GuessTile[] {
	const guessers = Object.keys(but.guesses);
	const order = (id: string): number => {
		const seat = players.indexOf(id);
		return seat >= 0 ? seat : players.length + guessers.indexOf(id);
	};
	const off = (tile: GuessTile): number => Math.abs(tile.guess - but.target);
	return Object.entries(but.guesses)
		.map(([id, guess]) => ({ id, guess, points: but.points[id] ?? 0 }))
		.sort((a, b) => off(a) - off(b) || order(a.id) - order(b.id));
}
