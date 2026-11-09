// The round in progress, as its game draws it: the room the Zapping hands the round's game, a pure
// function of the match's, and what tells one round from another. The server wraps the round's game
// unchanged, so its room is the round's game, phase, deadline and views as they are, with the room's
// step, seats and who's who: an action on it goes as the room's own. It says it's a round, whose
// banner holds the match's round and points, and never that it started, since the wheel said its line.
import { orNull, type GameSnapshot } from '@partydita/game-kit';
import { readShuffleGame, type ShuffleRound, type ShuffleView } from '@partydita/protocol';

/** The round in progress, read from the match's room. */
export interface RoundInPlay {
	/** What tells it from any other round: a new one, or one that replaced a skipped one, is another. */
	readonly key: string;
	/** Its game, by the id the room names it by, one this app doesn't have included. */
	readonly game: string;
	/** Its room, as its game draws it. */
	readonly room: GameSnapshot;
}

/**
 * The room of the round `current` as its game draws it, from the match's `snapshot`: its phase, its
 * deadline and its view, the player's private view, which is the round game's own, passed through,
 * and the rest as the match's.
 */
export function roundRoomOf(snapshot: GameSnapshot, current: ShuffleRound): GameSnapshot {
	return {
		...snapshot,
		phase: current.phase,
		deadline: current.deadline,
		view: current.view,
		started: false,
		asRound: true,
	};
}

/**
 * What tells a round from another: its round of the match, the wheel's spin it came from and its
 * game, as the production client keys it, so that a round that replaced a skipped one is another.
 */
export function roundKeyOf({
	stage,
	spinAt,
	current,
}: Pick<ShuffleView, 'stage' | 'spinAt'> & {
	readonly current: Pick<ShuffleRound, 'game'>;
}): string {
	return `${stage}@${spinAt}:${current.game}`;
}

/** The round in progress in the match's `snapshot`, or null between rounds or off the API's shape. */
export function roundIn(snapshot: GameSnapshot): RoundInPlay | null {
	const game = orNull(() => readShuffleGame(snapshot));
	if (game?.phase !== 'round') return null;
	const { current } = game.view;
	return {
		key: roundKeyOf(game.view),
		game: current.game,
		room: roundRoomOf(snapshot, current),
	};
}
