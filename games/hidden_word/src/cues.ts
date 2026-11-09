// What Hidden Word asks of the strip over it. During the turns, whoever plays stands out. As the
// word goes on, the table reacts: glad for whoever asks for a letter that's there, surprised as a
// word risked is wrong and as the balloon pops, and glad for whoever got the word and for the
// game's winners. A letter that isn't there and the clock bring none: the balloon's shake and its
// sound say it. Nobody points. The screen says all of it in 2D too.
import type { StripCues, StripReaction } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type HiddenWordGame } from '@partydita/protocol';
import { entered, moveBetween } from './news';

/** A reaction that the game's news brings. */
export interface TableReaction {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

/** Those at the table: never the audience's seat, which no one sits in. */
const seated = (ids: readonly string[]): string[] => ids.filter((id) => id !== AUDIENCE_SEAT);

/** Whose turn stands out at the table while the screen shows `game`, or null for nobody's. */
export function turnCueOf(game: HiddenWordGame | null): string | null {
	if (game?.phase !== 'turn') return null;
	const id = game.view.turnOf;
	return id === AUDIENCE_SEAT ? null : id;
}

/** One reaction for `ids`, or none when there's nobody at the table among them. */
const reacting = (ids: readonly string[], reaction: StripReaction): TableReaction[] => {
	const at = seated(ids);
	return at.length > 0 ? [{ ids: at, reaction }] : [];
};

/**
 * The reactions that `now` brings, coming after `before`. None after nothing: a first screen, or
 * one this app can't read, may come mid-phase, as on joining a game that runs, and its moment
 * has passed.
 */
export function reactionsBetween(
	before: HiddenWordGame | null,
	now: HiddenWordGame | null,
): readonly TableReaction[] {
	if (!before || !now) return [];
	switch (now.phase) {
		case 'turn': {
			const move = moveBetween(before, now);
			if (move?.kind === 'letter' && move.hits > 0) return reacting([move.by], 'joy');
			if (move?.kind === 'guess' && !move.right) return reacting(now.view.players, 'surprise');
			return [];
		}
		case 'word_result': {
			if (!entered(before, now)) return [];
			const { outcome, by } = now.view.result;
			if (outcome === 'popped') return reacting(now.view.players, 'surprise');
			return by === null ? [] : reacting([by], 'joy');
		}
		case 'game_over':
			return entered(before, now) ? reacting(now.view.winners, 'joy') : [];
	}
}

/**
 * Follows the game on screen on the strip: give it each `game` the screen draws, and the strip
 * shows whose turn it is, and each reaction once, as it comes.
 */
export function cueStrip(
	strip: Pick<StripCues, 'turn' | 'react'>,
): (game: HiddenWordGame | null) => void {
	let before: HiddenWordGame | null = null;
	return (game) => {
		strip.turn(turnCueOf(game));
		for (const { ids, reaction } of reactionsBetween(before, game)) strip.react(ids, reaction);
		before = game;
	};
}
