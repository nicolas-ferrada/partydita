// What the Impostor asks of the strip over it. In the discussion, each player points at who they
// suspect, and once the votes are revealed, at who they voted for; during the clues, whoever's turn
// it is stands out. As the game moves on, the table reacts: surprised as the vote is revealed,
// suspicious as one marks another, and glad for those who scored the round and for the game's
// winners. The screen says all of it in 2D too.
import type { StripCues, StripReaction } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type ImpostorGame } from '@partydita/protocol';

/** What holds at the table until the game moves on. */
export interface TableCues {
	/** Who points at whom, by who points. */
	readonly pointing: Readonly<Record<string, string>>;
	/** Whose turn it is, or null. */
	readonly turn: string | null;
}

/** A reaction that a moment of the game brings. */
export interface Moment {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

const NOBODY: Readonly<Record<string, string>> = {};

/** Those at the table: never the audience's seat, which no one sits in. */
const seated = (ids: readonly string[]): string[] => ids.filter((id) => id !== AUDIENCE_SEAT);

/** Who points at whom among those at the table. */
function pointingOf(by: Readonly<Record<string, string>>): Readonly<Record<string, string>> {
	return Object.fromEntries(
		Object.entries(by).filter(([from, to]) => from !== AUDIENCE_SEAT && to !== AUDIENCE_SEAT),
	);
}

/** What holds at the table while the screen shows `game`. */
export function tableCuesOf(game: ImpostorGame | null): TableCues {
	switch (game?.phase) {
		case 'clues':
			return { pointing: NOBODY, turn: game.view.currentTurn };
		case 'discussion':
			return { pointing: pointingOf(game.view.suspicions), turn: null };
		case 'vote_result':
			return { pointing: pointingOf(game.view.reveal.votes), turn: null };
		default:
			return { pointing: NOBODY, turn: null };
	}
}

/** One reaction for `ids`, or none when there's nobody. */
const moment = (ids: readonly string[], reaction: StripReaction): Moment[] =>
	ids.length > 0 ? [{ ids, reaction }] : [];

/**
 * The reactions that `now` brings, coming after `before`. None after nothing: a first screen, or
 * one this app can't read, may come mid-phase, as on joining a game that runs, and its moment
 * has passed.
 */
export function momentsBetween(
	before: ImpostorGame | null,
	now: ImpostorGame | null,
): readonly Moment[] {
	if (!before || !now) return [];
	const sameRound = before.view.round === now.view.round;
	const entered = before.phase !== now.phase || !sameRound;
	switch (now.phase) {
		case 'discussion': {
			// Each one who marks someone new, and not one who takes a mark back.
			const was = sameRound ? before.view.suspicions : NOBODY;
			const marks = now.view.suspicions;
			return moment(seated(Object.keys(marks).filter((id) => marks[id] !== was[id])), 'suspicion');
		}
		case 'vote_result':
			return entered ? moment(now.view.players, 'surprise') : [];
		case 'round_result': {
			const { points } = now.view.result;
			const scored = Object.keys(points).filter((id) => (points[id] ?? 0) > 0);
			return entered ? moment(seated(scored), 'joy') : [];
		}
		case 'game_over':
			return entered ? moment(seated(now.view.winners), 'joy') : [];
		default:
			return [];
	}
}

/**
 * Follows the game on screen on the strip: give it each `game` the screen draws, and the strip
 * shows what holds, and each moment once, as it comes.
 */
export function cueStrip(strip: StripCues): (game: ImpostorGame | null) => void {
	let before: ImpostorGame | null = null;
	return (game) => {
		const { pointing, turn } = tableCuesOf(game);
		strip.point(pointing);
		strip.turn(turn);
		for (const { ids, reaction } of momentsBetween(before, game)) strip.react(ids, reaction);
		before = game;
	};
}
