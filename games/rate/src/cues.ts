// What Rate asks of the strip over it. Each but's author is secret until its reveal, so while
// everyone writes and while a but is guessed, the strip shows nothing that singles anyone out,
// whatever the view holds: not even who has guessed, since the one who never does would be the
// author. As each but is revealed, its author stands out while the reveal shows, and the table
// reacts once: glad for whoever guessed its number exactly, the author glad too where the table read
// them, or surprised where it missed them though someone guessed. The table is glad for the round's
// best and for the game's winners. Nobody points, and the audience's seat, where no one sits, shows
// nothing. The screen says all of it in 2D too.
import type { StripCues, StripReaction } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type RateGame } from '@partydita/protocol';
import { madeBest } from './best';
import { exactOf, tableMissed, tableRead } from './hit';
import { entered } from './news';
import { revealedOf } from './reveal';

/** A reaction that the game's news brings. */
export interface TableReaction {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

/** Those of `ids` at the table, in the room's order: never the audience's seat, where no one sits. */
const atTable = (game: RateGame, ids: readonly string[]): string[] =>
	game.view.players.filter((id) => id !== AUDIENCE_SEAT && ids.includes(id));

/** Who stands out at the table while the screen shows `game`: a revealed but's author, or nobody. */
export function turnCueOf(game: RateGame | null): string | null {
	if (game?.phase !== 'reveal') return null;
	const but = revealedOf(game.view);
	return but === null ? null : (atTable(game, [but.by])[0] ?? null);
}

/** One reaction for those of `ids` at the table, or none when there's nobody there among them. */
const reacting = (
	game: RateGame,
	ids: readonly string[],
	reaction: StripReaction,
): TableReaction[] => {
	const at = atTable(game, ids);
	return at.length > 0 ? [{ ids: at, reaction }] : [];
};

/**
 * The reactions that `now` brings, coming after `before`. None after nothing: a first screen, or
 * one this app can't read, may come mid-phase, as on joining a game that runs, and its moment has
 * passed.
 */
export function reactionsBetween(
	before: RateGame | null,
	now: RateGame | null,
): readonly TableReaction[] {
	if (!before || !now || !entered(before, now)) return [];
	switch (now.phase) {
		case 'reveal': {
			const but = revealedOf(now.view);
			if (but === null) return [];
			const glad = tableRead(but) ? [...exactOf(but), but.by] : exactOf(but);
			return [
				...reacting(now, glad, 'joy'),
				...(tableMissed(but) ? reacting(now, [but.by], 'surprise') : []),
			];
		}
		case 'round_result': {
			const { players, result } = now.view;
			return reacting(
				now,
				players.filter((id) => madeBest(result, id)),
				'joy',
			);
		}
		case 'game_over':
			return reacting(now, now.view.winners, 'joy');
		default:
			return [];
	}
}

/**
 * Follows the game on screen on the strip: give it each `game` the screen draws, and the strip
 * shows who stands out, and each reaction once, as it comes.
 */
export function cueStrip(
	strip: Pick<StripCues, 'turn' | 'react'>,
): (game: RateGame | null) => void {
	let before: RateGame | null = null;
	return (game) => {
		strip.turn(turnCueOf(game));
		for (const { ids, reaction } of reactionsBetween(before, game)) strip.react(ids, reaction);
		before = game;
	};
}
