// What 21 asks of the strip over it. While a hand is played, nothing, whatever its view holds:
// everyone plays at once, and a 21 or a bust is the player's own until every hand turns, only a
// stand being public. As the hand settles, still nothing until every hand turns face up on this
// screen, so that no reaction tells how it went before the cards do. Then the table is glad for
// those who scored at their table, a win or a tie, and surprised for those who went over, as the
// rows' mint and coral tell it, and a cream pie flies into the face of each who went over, for no
// longer than a reaction; and at the game's end, it's glad for its winners. It reads only the view's
// outcomes and winners, once public: nothing of a player's own cards ever reaches it. Nobody stands
// out or points, the audience's seat reacts to nothing, and no end-of-round moment plays: the
// result is a few seconds long and comes after every hand, and the flip, the outcome's sound and the
// strip's reactions and pies carry it. The screen says all of it in 2D too.
import type { StripCues, StripReaction, StripStunt } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type TwentyOneGame } from '@partydita/protocol';
import { endedBetween, turnedBetween, type Shown } from './news';
import { seatResultOf } from './result';

/** A reaction that the game's news brings. */
export interface TableReaction {
	readonly ids: readonly string[];
	readonly reaction: StripReaction;
}

/**
 * Those at the table for whom `has` holds, in the room's order: never the audience's seat, where
 * no one sits, nor one who left.
 */
const atTable = (game: TwentyOneGame, has: (id: string) => boolean): string[] =>
	game.view.players.filter((id) => id !== AUDIENCE_SEAT && has(id));

/** One reaction for `ids`, or none when there's nobody. */
const reacting = (ids: readonly string[], reaction: StripReaction): TableReaction[] =>
	ids.length > 0 ? [{ ids, reaction }] : [];

/**
 * The reactions that `now` brings, coming after `before`. None after nothing: a first screen, or
 * one this app can't read, may come mid-hand or after the turn, and its moment has passed.
 */
export function reactionsBetween(before: Shown | null, now: Shown): readonly TableReaction[] {
	const was = before?.game ?? null;
	const { game } = now;
	if (before === null || was === null || game === null) return [];
	if (game.phase === 'result' && turnedBetween(before, now)) {
		const ended = (id: string) => seatResultOf(game.view, id);
		return [
			...reacting(
				atTable(game, (id) => (ended(id)?.points ?? 0) > 0),
				'joy',
			),
			...reacting(
				atTable(game, (id) => ended(id)?.outcome === 'bust'),
				'surprise',
			),
		];
	}
	if (game.phase === 'game_over' && endedBetween(was, game)) {
		return reacting(
			atTable(game, (id) => game.view.winners.includes(id)),
			'joy',
		);
	}
	return [];
}

/**
 * The stunts that `now` brings, coming after `before`, as its reactions come: as every hand turns on
 * this screen, a pie in the face for those at the table who went over, as the view's outcomes say;
 * nothing else. A bust is its owner's until then, so never before the turn, nor on a screen that
 * comes in after it.
 */
export function stuntsBetween(before: Shown | null, now: Shown): readonly StripStunt[] {
	const { game } = now;
	if (before === null || game?.phase !== 'result' || !turnedBetween(before, now)) return [];
	const over = atTable(game, (id) => seatResultOf(game.view, id)?.outcome === 'bust');
	return over.length > 0 ? [{ stunt: 'pie', ids: over }] : [];
}

/**
 * Follows the game on screen on the strip: give it what each screen shows, and the strip shows
 * each reaction, and plays each stunt, once, as it comes. It asks for nothing else.
 */
export function cueStrip(strip: Pick<StripCues, 'react' | 'stunt'>): (shown: Shown) => void {
	let before: Shown | null = null;
	return (shown) => {
		for (const { ids, reaction } of reactionsBetween(before, shown)) strip.react(ids, reaction);
		for (const stunt of stuntsBetween(before, shown)) strip.stunt?.(stunt);
		before = shown;
	};
}
