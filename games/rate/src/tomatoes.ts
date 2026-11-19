// The tomatoes Rate throws: as a round's result comes, at the author of the but the table missed
// most, where they sit at the table, as a stage's audience would at a line nobody could read. Once
// the round's moment, on its clearest clue, has given the screen back, so that they're in frame as
// the volley flies: the moment's camera is on someone else, and on a phone shows nobody beside them.
// Where no moment plays, at once. Over by the phase's end, quickened to fit, or not at all with too
// little left. Only as news: never on a screen that comes in on the result, nor again as the room
// opens again on it. The screen says the missed but in 2D too.
import type { StripCues, StripStunt } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type RateGame } from '@partydita/protocol';
import { entered } from './news';
import { highlightsOf } from './result';

/**
 * The tomatoes that `now` brings, coming after `before`: as the round's result comes, for the author
 * of the but it says the table missed most, where they sit at the table: never the audience's seat,
 * nor one who left. None after nothing, as a first screen may come mid-phase, nor for a round with
 * no missed but.
 */
export function tomatoesBetween(before: RateGame | null, now: RateGame | null): StripStunt | null {
	if (!before || now?.phase !== 'round_result' || !entered(before, now)) return null;
	const { view } = now;
	const missed = highlightsOf(view, view.result).find(({ kind }) => kind === 'missed');
	const by = missed?.but.by;
	if (by === undefined || by === AUDIENCE_SEAT || !view.players.includes(by)) return null;
	return { stunt: 'tomatoes', ids: [by] };
}

/**
 * Follows the game on screen for its tomatoes: give it each `game` the screen draws, with its phase's
 * deadline, and whether the round's moment holds the screen (`held`), and it throws each round's
 * once, as its result comes, or once the moment lets go of the screen, over by that deadline. A
 * volley still waiting as the result goes is dropped.
 */
export function followTomatoes(
	strip: Pick<StripCues, 'stunt'>,
): (game: RateGame | null, deadline: number | null, held: boolean) => void {
	let before: RateGame | null = null;
	let waiting: {
		readonly stunt: StripStunt;
		readonly until: number | null;
		readonly round: number;
	} | null = null;
	return (game, deadline, held) => {
		const thrown = tomatoesBetween(before, game);
		before = game;
		if (thrown && game) waiting = { stunt: thrown, until: deadline, round: game.view.round };
		if (!waiting) return;
		if (game?.phase !== 'round_result' || game.view.round !== waiting.round) {
			waiting = null;
			return;
		}
		if (held) return;
		strip.stunt?.(waiting.stunt, waiting.until);
		waiting = null;
	};
}
