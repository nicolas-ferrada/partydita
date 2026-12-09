// Infla ("¡Infla!"): hold to blow up the balloon and let go when it fills the dotted outline. Past
// it, the balloon pops while you hold; let go short of it, and it goes flat. Each balloon is one
// hold: letting go decides it. It grows faster and faster while held, and faster at higher speeds.
// Level 2: the outline changes size with each balloon. Level 3: two balloons, one after the other.
//
// Sizes are in millionths of the stage. The good zone is the outline's size give or take `band`.
import { abs, div, fasterSquared, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const INFLA = {
	/** A balloon's size before it is blown up. */
	start: 200_000,
	/** The good zone: the outline's size, give or take this much. */
	band: 100_000,
	/** Growth in the first tick held, at ×1.0. */
	v0: 3_000,
	/** What the growth gains each tick held, at ×1.0. */
	acc: 30,
	/** The outline at level 1. */
	target: 700_000,
	/** From level 2, the outline is one of these sizes: `targetMin` + a multiple of `targetStep`. */
	targetMin: 550_000,
	targetStep: 10_000,
	targetSteps: 25,
	/** Play time in ticks at ×1.0: 4 s, and 6 s for level 3's two balloons. */
	ticks: 240,
	ticksLong: 360,
} as const;

/** Still being played; the last balloon passed; one popped; one was let go short of the outline. */
export const INFLA_PLAYING: number = 0;
export const INFLA_PASSED: number = 1;
export const INFLA_POPPED: number = 2;
export const INFLA_SHORT: number = 3;

export interface InflaState {
	readonly tick: number;
	readonly speed: number;
	/** Each balloon's outline, in order. */
	readonly targets: readonly number[];
	/** The balloon being played (from 0). */
	readonly n: number;
	readonly size: number;
	/** What it grows the next tick held. */
	readonly vel: number;
	readonly held: boolean;
	readonly status: number;
	/** The precision of the balloons passed, added up. */
	readonly score: number;
}

/** How close to the outline a balloon was let go: 1000 right on it, 0 at the zone's edge. */
export function inflaPrecision(size: number, target: number): number {
	return 1000 - div(abs(size - target) * 1000, INFLA.band);
}

export const infla: Microgame<InflaState> = {
	id: 'infla',

	ticks: (level, speed) => scale(level === 3 ? INFLA.ticksLong : INFLA.ticks, speed),

	init(seed: number, level: Level, speed: number): InflaState {
		const next = splitmix32(seed);
		const targets: number[] = [];
		for (let k = 0; k < (level === 3 ? 2 : 1); k++) {
			targets.push(
				level === 1
					? INFLA.target
					: INFLA.targetMin + INFLA.targetStep * between(next, 0, INFLA.targetSteps),
			);
		}
		return {
			tick: 0,
			speed,
			targets,
			n: 0,
			size: INFLA.start,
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
				// Letting go decides the balloon: in the zone it passes, short of it it goes flat.
				held = false;
				const target = s.targets[n] ?? 0;
				if (size < target - INFLA.band) {
					status = INFLA_SHORT;
				} else {
					score += inflaPrecision(size, target);
					n += 1;
					if (n >= s.targets.length) status = INFLA_PASSED;
					else size = INFLA.start;
				}
			}
		}
		if (status === INFLA_PLAYING && held) {
			size += vel;
			vel += fasterSquared(INFLA.acc, s.speed);
			if (size > (s.targets[n] ?? 0) + INFLA.band) status = INFLA_POPPED;
		}
		return { ...s, tick: s.tick + 1, n, size, vel, held, status, score };
	},

	done: (s) => s.status !== INFLA_PLAYING,

	outcome(s) {
		const passed = s.status === INFLA_PASSED;
		return { passed, precision: passed ? div(s.score, s.targets.length) : 0 };
	},

	fields: (s) => [s.tick, s.n, s.size, s.vel, s.held ? 1 : 0, s.status, s.score, ...s.targets],
};
