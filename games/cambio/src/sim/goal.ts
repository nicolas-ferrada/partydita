// "Sigue hasta el cambio": how every microgame is passed and scored, and what a miss does.
//
// A microgame is a run of moments of the same kind: balloons, jumps, obstacles, boxes, gaps crossed,
// platforms reached, knives stuck. Its goal is the first few, and the screen shows it as a mark.
// Clearing them with no miss passes the microgame, which saves the heart; then it goes on, the same
// way, until its time is up, so playing well opens more play instead of a wait. Each moment cleared
// past the goal is a point.
//
// A miss never ends the play. Before the goal it fails the microgame, which costs one heart however
// many misses come after; past the goal it costs nothing. Either way the world holds still for
// `HURT_TICKS`, to see what went wrong, and the play goes on: the same moment again, or the next one.
// A failed microgame still gives its points, so there is something to play for to the end.
//
// A microgame follows the pattern with:
//   - its moments counted as they are cleared, and its `goal`, both in its state (`tally`);
//   - `missed` and `hurt` in its state (`Playing`), set by `missOf` and stepped by `hurting`;
//   - the precision of the goal's moments only, added up with `goalScore`;
//   - `outcome` from `outcomeOf`.
// Its moments go on as long as its time lasts: as many as fit, or more than anyone can clear.
import type { Outcome, Playing, Tally } from './types.ts';

/** How long the world holds still after a miss, at every speed: 0.6 s. */
export const HURT_TICKS = 36;

/** What a miss leaves in a state that got to [tally]: failed when the goal was not cleared yet, and the pause. */
export function missOf(s: Playing, tally: Tally): Pick<Playing, 'missed' | 'hurt'> {
	return { missed: s.missed || tally.cleared < tally.goal, hurt: HURT_TICKS };
}

/** [s] a tick later in the pause after a miss; as it ends, [again] puts the next try in place. */
export function hurting<S extends Playing>(s: S, again: (s: S) => S = (x) => x): S {
	const next = { ...s, tick: s.tick + 1, hurt: s.hurt - 1 };
	return next.hurt > 0 ? next : again(next);
}

/** The goal's precision so far, with moment [k] (from 0) cleared at [precision]: only the goal's moments count. */
export function goalScore(score: number, k: number, goal: number, precision: number): number {
	return k < goal ? score + precision : score;
}

/**
 * The outcome of a microgame that got to [tally], [missed] or not: passed once its goal was cleared
 * with no miss before it, the goal played at [precision] (0 to 1000), and a point for each moment
 * cleared past it, passed or not.
 */
export function outcomeOf(tally: Tally, missed: boolean, precision: number): Outcome {
	const past = tally.cleared - tally.goal;
	const passed = past >= 0 && !missed;
	return { passed, precision: passed ? precision : 0, extra: past > 0 ? past : 0 };
}
