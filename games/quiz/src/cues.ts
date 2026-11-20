// What Trivia asks of the strip over it. While a question is open, nothing, whatever its view holds,
// so that no cue hints at anyone's pick: everyone answers at once, nobody stands out and nobody
// points. As a question is revealed, the table is glad for those at it who got it right, and a bolt
// strikes those at it who got it wrong, no answer included: scorched, for no longer than a reaction.
// At the game's end, the table is glad for its winners. A reveal brings no end-of-round moment: the
// table's joy and the strike carry it, and the screen shows everything at once. The screen says all
// of it in 2D too.
import type { StripCues, StripReaction, StripStunt } from '@partydita/game-kit';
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
 * The stunts that `now` brings, coming after `before`, as its reactions come: as a question is
 * revealed, scorched for those at the table who got it wrong, as the reveal says, no answer
 * included; nothing else. Where nobody at the table got it right, that's the whole table, struck in
 * one ask, every flash at the same instant: the bigger bolt.
 */
export function stuntsBetween(
	before: QuizGame | null,
	now: QuizGame | null,
): readonly StripStunt[] {
	if (!before || !now || enterOf(before) === enterOf(now) || now.phase !== 'reveal') return [];
	const { result, correct } = now.view;
	const wrong = atTable(now, (id) => result.choices[id] !== correct);
	return wrong.length > 0 ? [{ stunt: 'scorched', ids: wrong }] : [];
}

/**
 * Follows the game on screen on the strip: give it each `game` the screen draws, and the strip
 * shows each reaction, and plays each stunt, once, as it comes. It asks for nothing else.
 */
export function cueStrip(
	strip: Pick<StripCues, 'react' | 'stunt'>,
): (game: QuizGame | null) => void {
	let before: QuizGame | null = null;
	return (game) => {
		for (const { ids, reaction } of reactionsBetween(before, game)) strip.react(ids, reaction);
		for (const stunt of stuntsBetween(before, game)) strip.stunt?.(stunt);
		before = game;
	};
}
