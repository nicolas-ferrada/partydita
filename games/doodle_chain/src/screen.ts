// What Garabato en cadena's screen draws, read from the room's snapshot alone: the phase and its
// public view, the same for everyone, who's who, whether the player watches, as the room, the view
// or their own view says, their own part of the turn on screen, and the "me encanta" they gave.
import {
	orNull,
	privateViewOf,
	screenRoomOf,
	watchingOf,
	type GameSnapshot,
	type ScreenRoom,
} from '@partydita/game-kit';
import {
	readDoodleChainGame,
	readDoodleChainPrivate,
	type DoodleChainGame,
	type DoodleTurnPrivate,
} from '@partydita/protocol';

/** A snapshot, replaced whole by the next one. */
export interface Screen extends ScreenRoom {
	/**
	 * The phase and its public view, or null while there's nothing to draw: a phase this app doesn't
	 * know, as a newer server's, or a view off the API's shape. The next one it can read draws again.
	 */
	readonly game: DoodleChainGame | null;
	/** The player has no seat in the game: they watch it, the audience too. */
	readonly watching: boolean;
	/**
	 * The player's part of the turn on screen: the chain, what came before them in it, and in the
	 * writing their idea. Null outside a turn, for one who watches, and for the moment their own
	 * view is still the turn before's.
	 */
	readonly own: DoodleTurnPrivate | null;
	/** The step each album has the player's "me encanta" on, by album. */
	readonly liked: Readonly<Record<string, number>>;
}

export function screenOf(snapshot: GameSnapshot): Screen {
	const game = orNull(() => readDoodleChainGame(snapshot));
	const mine = orNull(() => readDoodleChainPrivate(privateViewOf(snapshot)));
	const inTurn = game?.phase === 'write' || game?.phase === 'draw' || game?.phase === 'describe';
	const own =
		inTurn && mine?.role === 'player' && 'turn' in mine && mine.turn === game.view.turn
			? mine
			: null;
	return {
		...screenRoomOf(snapshot),
		game,
		watching:
			watchingOf(snapshot, game?.view.players) ||
			snapshot.inAudience === true ||
			mine?.role === 'spectator',
		own,
		liked: mine?.role === 'player' && 'likes' in mine ? mine.likes : {},
	};
}
