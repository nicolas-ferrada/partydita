// Infla ("¡Infla!"): hold to blow up the balloon and let go when it fills the dotted outline. Past
// it, the balloon pops while you hold; let go short of it, and it goes flat. Each balloon is one
// hold: letting go decides it. It grows faster and faster while held, and faster at higher speeds.
// The goal is one balloon (two at level 3); then another comes, half blown up, and another, until
// the time is up: each one let go in its outline is a point (goal.ts). Level 2: the outline changes
// size with each balloon. Level 3: every balloon comes half blown up, so the goal's two fit in the
// same seconds.
//
// Sizes are in millionths of the stage. The good zone is the outline's size give or take `band`,
// which widens past ×1.5 (`roomy`).
import { goalScore, outcomeOf } from './goal.ts';
import { abs, div, fasterSquared, faster, roomy, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const INFLA = {
	/** A balloon's size before it is blown up; half blown up, level 3's and every one past the goal. */
	start: 200_000,
	startHalf: 400_000,
	/** The good zone: the outline's size, give or take this much (up to ×1.5). */
	band: 100_000,
	/** Growth in the first tick held, at ×1.0. */
	v0: 3_000,
	/** What the growth gains each tick held, at ×1.0. */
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
	/** The balloons the goal asks for, by level. */
	goal: [1, 1, 2],
	/** The balloons there are: more than fit in the time. */
	most: 12,
	/** Play time in ticks at ×1.0, at every level: 4 s. */
	ticks: 240,
} as const;

/** Still being played; every balloon there was let go in its outline; one popped; one was let go short of it. */
export const INFLA_PLAYING: number = 0;
export const INFLA_CLEARED: number = 1;
export const INFLA_POPPED: number = 2;
export const INFLA_SHORT: number = 3;

export interface InflaState {
	readonly tick: number;
	readonly speed: number;
	/** Each balloon's outline, in order. */
	readonly targets: readonly number[];
	/** The good zone's half, at this speed. */
	readonly band: number;
	/** The size of the goal's balloons before they are blown up. */
	readonly from: number;
	/** The balloons the goal asks for. */
	readonly goal: number;
	/** The balloon being played (from 0): those let go in their outline so far. */
	readonly n: number;
	readonly size: number;
	/** What it grows the next tick held. */
	readonly vel: number;
	readonly held: boolean;
	readonly status: number;
	/** The precision of the goal's balloons, added up. */
	readonly score: number;
}

/** How close to the outline a balloon was let go: 1000 right on it, 0 at the zone's edge. */
export function inflaPrecision(size: number, target: number, band: number): number {
	return 1000 - div(abs(size - target) * 1000, band);
}

/** Balloon [n]'s size before it is blown up: the goal's, or half blown up past it. */
export function inflaStart(s: InflaState, n: number): number {
	return n < s.goal ? s.from : INFLA.startHalf;
}

export const infla: Microgame<InflaState> = {
	id: 'infla',
	control: 'hold',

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
		return {
			tick: 0,
			speed,
			targets,
			band: roomy(INFLA.band, speed),
			from,
			goal: INFLA.goal[level - 1] ?? 1,
			n: 0,
			size: from,
			vel: 0,
			held: false,
			status: INFLA_PLAYING,
			score: 0,
		};
	},

	step(s: InflaState, input: readonly Kind[]): InflaState {
		if (s.status !== INFLA_PLAYING) return s;
		let { n, size, vel, held, status, score } = s;
		for (const kind of input) {
			if (status !== INFLA_PLAYING) break;
			if (kind === 'down' && !held) {
				held = true;
				vel = faster(INFLA.v0, s.speed);
			} else if (kind === 'up' && held) {
				// Letting go decides the balloon: in the zone it counts, short of it it goes flat.
				held = false;
				const target = s.targets[n] ?? 0;
				if (size < target - s.band) {
					status = INFLA_SHORT;
				} else {
					score = goalScore(score, n, s.goal, inflaPrecision(size, target, s.band));
					n += 1;
					if (n >= s.targets.length) status = INFLA_CLEARED;
					else size = inflaStart(s, n);
				}
			}
		}
		if (status === INFLA_PLAYING && held) {
			size += vel;
			vel += fasterSquared(INFLA.acc, s.speed);
			if (size > (s.targets[n] ?? 0) + s.band) status = INFLA_POPPED;
		}
		return { ...s, tick: s.tick + 1, n, size, vel, held, status, score };
	},

	done: (s) => s.status !== INFLA_PLAYING,

	outcome: (s) => outcomeOf(infla.tally(s), div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.n }),

	fields: (s) => [
		s.tick,
		s.band,
		s.from,
		s.goal,
		s.n,
		s.size,
		s.vel,
		s.held ? 1 : 0,
		s.status,
		s.score,
		...s.targets,
	],
};
