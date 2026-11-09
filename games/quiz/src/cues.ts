// What Trivia asks of the strip over it. While a question is open, nothing, whatever its view holds,
// so that no cue hints at anyone's pick: everyone answers at once, nobody stands out and nobody
// points. As a question is revealed, the table is glad for those at it who got it right, and at the
// game's end, for its winners. A reveal brings no end-of-round moment: the table's joy carries it,
// and the screen shows everything at once. The screen says all of it in 2D too.
import type { StripCues, StripReaction } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type QuizGame } from '@partydita/protocol';
import { enterOf } from './header';

/** A reaction that the game's news brings. */
export interface TableReaction {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

/**
 * Those of `ids` at the table, in the room's order: never the audience's seat, which no one sits
 * in, nor one who left.
 */
const atTable = (game: QuizGame, ids: (id: string) => boolean): string[] =>
	game.view.players.filter((id) => id !== AUDIENCE_SEAT && ids(id));

/** One reaction for `ids`, or none when there's nobody. */
const reacting = (ids: readonly string[], reaction: StripReaction): TableReaction[] =>
	ids.length > 0 ? [{ ids, reaction }] : [];

/**
 * The reactions that `now` brings, coming after `before`. None after nothing: a first screen, or
 * one this app can't read, may come mid-phase, as on joining a game that runs, and its moment
 * has passed.
 */
export function reactionsBetween(
	before: QuizGame | null,
	now: QuizGame | null,
): readonly TableReaction[] {
	if (!before || !now || enterOf(before) === enterOf(now)) return [];
	switch (now.phase) {
		case 'question':
			return [];
		case 'reveal': {
			const { result, correct } = now.view;
			return reacting(
				atTable(now, (id) => result.choices[id] === correct),
				'joy',
			);
		}
		case 'game_over':
			return reacting(
				atTable(now, (id) => now.view.winners.includes(id)),
				'joy',
			);
	}
}

/**
 * Follows the game on screen on the strip: give it each `game` the screen draws, and the strip
 * shows each reaction once, as it comes. It asks for nothing else.
 */
export function cueStrip(strip: Pick<StripCues, 'react'>): (game: QuizGame | null) => void {
	let before: QuizGame | null = null;
	return (game) => {
		for (const { ids, reaction } of reactionsBetween(before, game)) strip.react(ids, reaction);
		before = game;
	};
}
