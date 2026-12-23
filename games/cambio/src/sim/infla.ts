// Infla ("¡Para!"): the balloon blows up by itself, faster and faster, and a tap ties it when it
// fills the dotted outline. Tied short of it, it goes flat; left past it, it pops: both a miss, and
// another balloon comes for the same outline. The goal is two balloons; then another comes, and
// another, until the time is up, each one tied in its outline a point (goal.ts). Each waits a moment
// before it starts to grow, and a tap does nothing meanwhile. The first comes nearly empty and the
// rest, after a miss too, half blown up. It grows faster at higher speeds. Level 2: the outline
// changes size with each balloon. Level 3: the first one comes half blown up too.
//
// Sizes are in millionths of the stage. The good zone is the outline's size give or take `band`.
import { goalScore, hurting, missOf, outcomeOf } from './goal.ts';
import { abs, div, faster, fasterSquared, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame, Playing } from './types.ts';

export const INFLA = {
	/** The first balloon's size as it comes; half blown up, level 3's first and every other one. */
	start: 200_000,
	startHalf: 400_000,
	/** The good zone: the outline's size, give or take this much. */
	band: 100_000,
	/** Growth in the first tick, at ×1.0. */
	v0: 3_000,
	/** What the growth gains each tick, at ×1.0. */
	acc: 30,
	/** The outline at level 1. */
	target: 700_000,
	/** At level 2, the outline is one of these sizes: `targetMin` + a multiple of `targetStep`. */
	targetMin: 550_000,
	targetStep: 10_000,
	targetSteps: 25,
	/** At level 3, each balloon's outline is `halfMin` + a multiple of `targetStep`. */
	halfMin: 600_000,
	halfSteps: 10,
	/** The balloons the goal asks for. */
	goal: 2,
	/** The balloons there are: more than fit in the time. */
	most: 12,
	/** The ticks a balloon waits before it grows, at ×1.0. */
	rest: 18,
	/** Play time in ticks at ×1.0, at every level: 6 s. */
	ticks: 360,
} as const;

export interface InflaState extends Playing {
	readonly speed: number;
	/** Each balloon's outline, in order. */
	readonly targets: readonly number[];
	/** The first balloon's size as it comes. */
	readonly from: number;
	/** The balloons the goal asks for. */
	readonly goal: number;
	/** The balloon being played (from 0): those tied in their outline so far. */
	readonly n: number;
	/** Ticks left before it grows (0: growing). */
	readonly rest: number;
	/** Its size; in the pause after a miss, the size it popped or was tied at. */
	readonly size: number;
	/** What it grows the next tick. */
	readonly vel: number;
	/** The precision of the goal's balloons, added up. */
	readonly score: number;
}

/** How close to the outline a balloon was tied: 1000 right on it, 0 at the zone's edge. */
export function inflaPrecision(size: number, target: number): number {
	return 1000 - div(abs(size - target) * 1000, INFLA.band);
}

/** A balloon of [size] against its outline: short of the good zone (below 0), in it (0), or past it, popped (above 0). */
export function inflaFit(size: number, target: number): number {
	return size < target - INFLA.band ? -1 : size > target + INFLA.band ? 1 : 0;
}

/** [s] with balloon [n] as it comes, still for a moment: a second try at the first is as quick as the rest. */
function comes(s: InflaState, n: number): InflaState {
	const size = n === 0 && !s.missed ? s.from : INFLA.startHalf;
	return { ...s, n, size, vel: faster(INFLA.v0, s.speed), rest: scale(INFLA.rest, s.speed) };
}

export const infla: Microgame<InflaState> = {
	id: 'infla',

	ticks: (_level, speed) => scale(INFLA.ticks, speed),

	init(seed: number, level: Level, speed: number): InflaState {
		const next = splitmix32(seed);
		const targets: number[] = [];
		for (let k = 0; k < INFLA.most; k++) {
			targets.push(
				level === 1
					? INFLA.target
					: level === 2
						? INFLA.targetMin + INFLA.targetStep * between(next, 0, INFLA.targetSteps)
						: INFLA.halfMin + INFLA.targetStep * between(next, 0, INFLA.halfSteps),
			);
		}
		const from = level === 3 ? INFLA.startHalf : INFLA.start;
		const base = { tick: 0, missed: false, hurt: 0, speed, targets, from, goal: INFLA.goal, n: 0, rest: 0, size: 0, vel: 0, score: 0 };
		return comes(base, 0);
	},

	step(s: InflaState, input: readonly Kind[]): InflaState {
		if (infla.done(s)) return s;
		if (s.hurt > 0) return hurting(s, (x) => comes(x, x.n));
		const now = { ...s, tick: s.tick + 1 };
		if (s.rest > 0) return { ...now, rest: s.rest - 1 };
		const target = s.targets[s.n] ?? 0;
		if (input.includes('down')) {
			if (inflaFit(s.size, target) < 0) return { ...now, ...missOf(s, infla.tally(s)) };
			const score = goalScore(s.score, s.n, s.goal, inflaPrecision(s.size, target));
			return comes({ ...now, score }, s.n + 1);
		}
		const size = s.size + s.vel;
		const grown = { ...now, size, vel: s.vel + fasterSquared(INFLA.acc, s.speed) };
		return inflaFit(size, target) > 0 ? { ...grown, ...missOf(s, infla.tally(s)) } : grown;
	},

	done: (s) => s.n >= s.targets.length,

	outcome: (s) => outcomeOf(infla.tally(s), s.missed, div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.n }),

	fields: (s) => [
		s.tick,
		s.missed ? 1 : 0,
		s.hurt,
		s.from,
		s.goal,
		s.n,
		s.rest,
		s.size,
		s.vel,
		s.score,
		...s.targets,
	],
};
