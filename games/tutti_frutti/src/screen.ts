// What Tutti Frutti's screen draws, read from the room's snapshot alone: the phase and its public
// view, what the player's private view holds for the phase and the round on screen, and who's who.
// The private view isn't sent again after each save, and one of an earlier phase may linger a
// moment: it's read only in its own phase, and only for the round the public view is in. Someone in
// the room's audience plays as its seat in the rounds the view says it plays, never among the
// players, and has no private view.
import {
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import {
	readTuttiFruttiGame,
	readTuttiFruttiPrivate,
	type TuttiFruttiGame,
} from '@partydita/protocol';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, a view of the game's earlier rules, or a view off the API's shape.
	 * The next one it can read draws again.
	 */
	readonly game: TuttiFruttiGame | null;
	/**
	 * The player has no seat this round: they watch until the next one lets them in. In the audience,
	 * its seat doesn't play this round.
	 */
	readonly watching: boolean;
	/** The category the player wrote, as the server cleaned it, while the players write theirs. */
	readonly category: string | null;
	/** The player's saved answers, by category id, while the round's writing is open or closing. */
	readonly answers: Readonly<Record<string, string>> | null;
	/**
	 * What the player sent and the server didn't keep, as it has a word that isn't allowed, by
	 * category id, while the round's writing is open or closing.
	 */
	readonly blocked: Readonly<Record<string, string>>;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readTuttiFruttiGame(snapshot));
	const own = orNull(() => readTuttiFruttiPrivate(privateViewOf(snapshot)));
	const watching =
		snapshot.inAudience === true
			? snapshot.watching || game?.view.audience !== true
			: watchingOf(snapshot, game?.view.players) || own?.role === 'spectator';
	// A seated player's own view of the round on screen: one of the round before is left out.
	const fresh = !watching && own?.role === 'player' && own.round === game?.view.round ? own : null;
	const phase = game?.phase;
	const sheet =
		(phase === 'writing' || phase === 'closing') && fresh !== null && 'answers' in fresh
			? fresh
			: null;
	return {
		...screenRoomOf(snapshot),
		game,
		watching,
		category:
			phase === 'category_write' && fresh !== null && 'category' in fresh ? fresh.category : null,
		answers: sheet?.answers ?? null,
		blocked: sheet?.blocked ?? {},
	};
}
