// The watermelon Tutti Frutti drops: as a round's result comes, on whoever called STOP! too soon and
// scores nothing for it, where they sit at the table: overconfidence punished, with the fruit the
// game is named after. Once the round's moment, on its top scorer, has given the screen back, so
// that they're in frame as it falls: the moment's camera is on someone else, and on a phone shows
// nobody beside them. Where no moment plays, at once. Over by the phase's end, quickened to fit, or
// not at all with too little left. Only as news: never on a screen that comes in on the result, nor
// again as the room opens again on it. The screen says the penalty in 2D too.
import type { StripCues, StripStunt } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type TuttiFruttiGame } from '@partydita/protocol';

/**
 * The watermelon that `now` brings, coming after `before`: as the round's result comes, for whoever
 * it says called STOP! too soon (`bastaPenalty`), where they sit at the table: never the audience's
 * seat, nor one who left. None after nothing, as a first screen may come mid-phase, nor for a round
 * with no penalty.
 */
export function watermelonBetween(
	before: TuttiFruttiGame | null,
	now: TuttiFruttiGame | null,
): StripStunt | null {
	if (!before || now?.phase !== 'round_result') return null;
	if (before.phase === 'round_result' && before.view.round === now.view.round) return null;
	const penalized = now.view.result.bastaPenalty;
	if (penalized === null || penalized === AUDIENCE_SEAT || !now.view.players.includes(penalized))
		return null;
	return { stunt: 'watermelon', ids: [penalized] };
}

/**
 * Follows the game on screen for its watermelon: give it each `game` the screen draws, with its
 * phase's deadline, and whether the round's moment holds the screen (`held`), and it drops each
 * round's once, as its result comes, or once the moment lets go of the screen, over by that
 * deadline. One still waiting as the result goes is dropped.
 */
export function followWatermelon(
	strip: Pick<StripCues, 'stunt'>,
): (game: TuttiFruttiGame | null, deadline: number | null, held: boolean) => void {
	let before: TuttiFruttiGame | null = null;
	let waiting: {
		readonly stunt: StripStunt;
		readonly until: number | null;
		readonly round: number;
	} | null = null;
	return (game, deadline, held) => {
		const dropped = watermelonBetween(before, game);
		before = game;
		if (dropped && game) waiting = { stunt: dropped, until: deadline, round: game.view.round };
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
