// "Sigue hasta el cambio": how every microgame is passed and scored.
//
// A microgame is a run of moments of the same kind: balloons, jumps, obstacles, boxes, gaps crossed,
// platforms reached, knives stuck, black rings broken through. Its goal is the first few, and the
// screen shows it as a mark. Clearing them passes the microgame, which saves the heart; then it goes
// on, the same way, until its time is up, so playing well opens more play instead of a wait. Each
// moment cleared past the goal is a point, and a miss past it only ends the run: it never costs a
// heart, so the points are never a gamble.
//
// A microgame follows the pattern with:
//   - its moments counted as they are cleared, and its `goal`, both in its state (`tally`);
//   - a status that stays "playing" past the goal, and ends on a miss, before the goal or after it;
//   - the precision of the goal's moments only, added up with `goalScore`;
//   - `outcome` from `outcomeOf`: passed as soon as the goal was cleared, whatever came after.
// Its moments go on as long as its time lasts: as many as fit, or more than anyone can clear.
import type { Outcome, Tally } from './types.ts';

/** The goal's precision so far, with moment [k] (from 0) cleared at [precision]: only the goal's moments count. */
export function goalScore(score: number, k: number, goal: number, precision: number): number {
	return k < goal ? score + precision : score;
}

/**
 * The outcome of a microgame that got to [tally]: passed once its goal was cleared, the goal
 * played at [precision] (0 to 1000), and a point for each moment cleared past it.
 */
export function outcomeOf(tally: Tally, precision: number): Outcome {
	const passed = tally.cleared >= tally.goal;
	return {
		passed,
		precision: passed ? precision : 0,
		extra: passed ? tally.cleared - tally.goal : 0,
	};
}
