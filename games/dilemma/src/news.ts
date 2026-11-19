// What the room's news brings from one screen of the game to the next, which its sounds and the
// strip's cues follow: a phase that came, another phase or the same one of another dilemma, and at
// a reveal, how each pick fared, as the production client tells it for its sounds, and how the own
// vote of someone in the audience fared. Nothing here decides: the server counts every pick and
// point, and this only reads its result.
import type { DilemmaGame, DilemmaResult, DilemmaSide } from '@partydita/protocol';

/** Whether `now`'s phase came since `before`: another phase, or the same one of another dilemma. */
export function entered(before: DilemmaGame, now: DilemmaGame): boolean {
	return before.phase !== now.phase || before.view.index !== now.view.index;
}

/**
 * How a pick fared at its reveal: on the side more picked, alone on its side against two or more,
 * or neither, as with no pick, a tie, a smaller side not alone, or alone against one.
 */
export type Fare = 'bigger' | 'alone' | 'neither';

/** The production client's "alone against two or more", which the sounds and crickets follow. */
const AGAINST_MANY = 2;

/**
 * How the pick of `id` fared in `result`: on the side the view says more picked, or alone on its
 * side, as the points the view gives them say, against at least two picks of the other, as the
 * view counts them, the audience's seat's included.
 */
export function fareOf(result: DilemmaResult, id: string): Fare {
	const pick = result.picks[id] ?? null;
	if (pick === null) return 'neither';
	if (result.majority === pick) return 'bigger';
	const other = pick === 0 ? 1 : 0;
	// By the API's scoring, a pick scores one for each other who picked the same: none is alone.
	const alone = (result.points[id] ?? 0) <= 0;
	return alone && result.counts[other] >= AGAINST_MANY ? 'alone' : 'neither';
}

/**
 * How the own vote of someone in the audience fared in `result`, where it isn't among the picks: on
 * the side the view says more picked, or picked by nobody at the table, the seat included, as the
 * view counts them, against at least two picks of the other, or neither, as with no vote.
 */
export function fareOfVote(result: DilemmaResult, vote: DilemmaSide | null): Fare {
	if (vote === null) return 'neither';
	if (result.majority === vote) return 'bigger';
	const other = vote === 0 ? 1 : 0;
	return result.counts[vote] === 0 && result.counts[other] >= AGAINST_MANY ? 'alone' : 'neither';
}
