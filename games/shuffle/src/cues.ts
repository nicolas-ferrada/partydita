// What the Zapping asks of the strip over it, from the view's places and winners alone: as the
// standings come, the table is glad for the round's first places, a shared one included, and on the
// podium, for the match's winners. Nothing as the wheel spins, and nothing while a round plays, whose
// game cues the strip its own way, its cues going with it; and no end-of-round moment of its own,
// since the round's game may have just played its own and the standings show everything at once.
// Nobody points or stands out, and the audience's seat, where no one sits, shows nothing. The screen
// says all of it in 2D too.
import type { StripCues, StripReaction } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type ShuffleGame } from '@partydita/protocol';
import { enterOf } from './banner';
import { lastRoundOf, placeIn } from './standings';

/** A reaction that the match's news brings. */
export interface TableReaction {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

/**
 * The match's players who are `ids`, in the room's order: never the audience's seat, where no one
 * sits, nor one who left the match.
 */
const atTable = (game: ShuffleGame, ids: (id: string) => boolean): string[] =>
	game.view.players.filter((id) => id !== AUDIENCE_SEAT && ids(id));

/** One reaction for `ids`, or none when there's nobody. */
const reacting = (ids: readonly string[], reaction: StripReaction): TableReaction[] =>
	ids.length > 0 ? [{ ids, reaction }] : [];

/**
 * The reactions that `now` brings, coming after `before`. None after nothing: a first screen, or one
 * this app can't read, may come mid-phase, as on joining a match that runs, and its moment has
 * passed.
 */
export function reactionsBetween(
	before: ShuffleGame | null,
	now: ShuffleGame | null,
): readonly TableReaction[] {
	if (!before || !now || enterOf(before) === enterOf(now)) return [];
	switch (now.phase) {
		case 'standings': {
			const round = lastRoundOf(now.view);
			return reacting(
				atTable(now, (id) => placeIn(round, id) === 1),
				'joy',
			);
		}
		case 'game_over':
			return reacting(
				atTable(now, (id) => now.view.winners.includes(id)),
				'joy',
			);
		default:
			return [];
	}
}

/**
 * Follows the match on screen on the strip: give it each `game` the screen draws, and the strip shows
 * each reaction once, as it comes. It asks for nothing else.
 */
export function cueStrip(strip: Pick<StripCues, 'react'>): (game: ShuffleGame | null) => void {
	let before: ShuffleGame | null = null;
	return (game) => {
		for (const { ids, reaction } of reactionsBetween(before, game)) strip.react(ids, reaction);
		before = game;
	};
}
