// The round in progress, as its game draws it: the room the Zapping hands the round's game, a pure
// function of the match's, and what tells one round from another. The server wraps the round's game
// unchanged, so its room is the round's game, phase, deadline and views as they are, with the room's
// step, seats and who's who: an action on it goes as the room's own. It says it's a round, whose
// banner holds the match's round and points, and never that it started, since the wheel said its line.
// The room's audience is the match's, but for its last vote, which the room keeps under the match:
// the round's game gets it only where it's this round's, under its own name and key, so that no game
// knows of the match, and never another round's, of the same game or not.
import { orNull, type GameCrowd, type GameSnapshot } from '@partydita/game-kit';
import {
	readShuffleGame,
	shuffleRoundVoteKey,
	type AudienceVote,
	type ShuffleRound,
	type ShuffleView,
} from '@partydita/protocol';
import { SHUFFLE } from './lobby/options';

/** The round in progress, read from the match's room. */
export interface RoundInPlay {
	/** What tells it from any other round: a new one, or one that replaced a skipped one, is another. */
	readonly key: string;
	/** Its game, by the id the room names it by, one this app doesn't have included. */
	readonly game: string;
	/** Its room, as its game draws it. */
	readonly room: GameSnapshot;
}

/** A round of the match, as its view names it: its stage, the wheel's spin it came from, and itself. */
type Round = Pick<ShuffleView, 'stage' | 'spinAt'> & { readonly current: ShuffleRound };

/**
 * The room's `last` vote as the game of `round` reads it: one kept under the match for this round,
 * under the round game's own name and key; none for another round's, nor for any other.
 */
function roundVoteOf(last: AudienceVote | null, round: Round): AudienceVote | null {
	if (last === null || last.game !== SHUFFLE) return null;
	const key = shuffleRoundVoteKey(last.key, round);
	return key === null ? null : { ...last, game: round.current.game, key };
}

/** The room's audience as the game of `round` reads it: the match's, with its last vote, if this round's. */
function roundCrowdOf(crowd: GameCrowd, round: Round): GameCrowd {
	return { ...crowd, last: roundVoteOf(crowd.last, round) };
}

/**
 * The room of the round in progress, `round`, as its game draws it, from the match's `snapshot`: its
 * phase, its deadline and its view, the player's private view, which is the round game's own, passed
 * through, the room's audience with only this round's last vote, and the rest as the match's.
 */
export function roundRoomOf(snapshot: GameSnapshot, round: Round): GameSnapshot {
	const { current } = round;
	return {
		...snapshot,
		phase: current.phase,
		deadline: current.deadline,
		view: current.view,
		started: false,
		asRound: true,
		...(snapshot.crowd === undefined ? {} : { crowd: roundCrowdOf(snapshot.crowd, round) }),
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
	return {
		key: roundKeyOf(game.view),
		game: game.view.current.game,
		room: roundRoomOf(snapshot, game.view),
	};
}
