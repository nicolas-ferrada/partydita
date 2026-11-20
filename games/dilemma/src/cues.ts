// What Dilemma asks of the strip over it. Nobody stands out and nobody points: everyone picks at
// once, and a side isn't anyone to point at. At each reveal, the table is glad for those at it who
// scored the most with the dilemma, both sides of a tie where each scored, and whoever was alone on
// their side against two or more, as the sounds tell it, is left alone with the crickets: a
// spotlight, chirps and a tumbleweed, while the rest of the table stares. It's glad for the game's
// winners. Nothing it shows is secret: the picks show only as the reveal makes them public. The
// screen says all of it in 2D too.
import type { StripCues, StripReaction, StripStunt } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type DilemmaGame, type DilemmaResult } from '@partydita/protocol';
import { entered, fareOf } from './news';

/** A reaction that the game's news brings. */
export interface TableReaction {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

/** Those at the table: never the audience's seat, which no one sits in. */
const seated = (ids: readonly string[]): string[] => ids.filter((id) => id !== AUDIENCE_SEAT);

/**
 * Those of `players` at the table who scored the most with the dilemma, in the room's order, a tie
 * included: nobody when nobody scored.
 */
export function bestAtTable(
	players: readonly string[],
	result: Pick<DilemmaResult, 'points'>,
): readonly string[] {
	const best = Math.max(0, ...Object.values(result.points));
	return best > 0 ? seated(players).filter((id) => result.points[id] === best) : [];
}

/**
 * Those of `players` at the table who were alone on their side, against two or more, as the view
 * tells it (`fareOf`), the audience's seat's pick counted as any: never the seat itself.
 */
export function aloneAtTable(players: readonly string[], result: DilemmaResult): readonly string[] {
	return seated(players).filter((id) => fareOf(result, id) === 'alone');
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
	before: DilemmaGame | null,
	now: DilemmaGame | null,
): readonly TableReaction[] {
	if (!before || !now || !entered(before, now)) return [];
	switch (now.phase) {
		case 'choose':
			return [];
		case 'reveal':
			return reacting(bestAtTable(now.view.players, now.view.result), 'joy');
		case 'game_over':
			return reacting(now.view.winners, 'joy');
	}
}

/**
 * The stunts that `now` brings, coming after `before`, as its reactions come: as a dilemma is
 * revealed, the crickets for whoever at the table was alone on their side against two or more;
 * nothing else.
 */
export function stuntsBetween(
	before: DilemmaGame | null,
	now: DilemmaGame | null,
): readonly StripStunt[] {
	if (!before || !now || !entered(before, now) || now.phase !== 'reveal') return [];
	const alone = aloneAtTable(now.view.players, now.view.result);
	return alone.length > 0 ? [{ stunt: 'crickets', ids: alone }] : [];
}

/**
 * Follows the game on screen on the strip: give it each `game` the screen draws, and the strip
 * shows each reaction, and plays each stunt, once, as it comes. It asks for nothing else: nobody
 * stands out or points, and no moment plays.
 */
export function cueStrip(
	strip: Pick<StripCues, 'react' | 'stunt'>,
): (game: DilemmaGame | null) => void {
	let before: DilemmaGame | null = null;
	return (game) => {
		for (const { ids, reaction } of reactionsBetween(before, game)) strip.react(ids, reaction);
		for (const stunt of stuntsBetween(before, game)) strip.stunt?.(stunt);
		before = game;
	};
}
