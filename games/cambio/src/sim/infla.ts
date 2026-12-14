// Infla ("¡Infla!"): hold to blow up the balloon and let go when it fills the dotted outline. Past
// it, the balloon pops while you hold; let go short of it, and it goes flat. Each balloon is one
// hold: letting go decides it. It grows faster and faster while held, and faster at higher speeds.
// Level 2: the outline changes size with each balloon. Level 3: two balloons, one after the other,
// each coming half blown up, so both fit in the same seconds.
//
// Sizes are in millionths of the stage. The good zone is the outline's size give or take `band`,
// which widens past ×1.5 (`roomy`).
import { abs, div, fasterSquared, faster, roomy, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const INFLA = {
	/** A balloon's size before it is blown up, and level 3's, which come half blown up. */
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
	/** Play time in ticks at ×1.0, at every level: 4 s. */
	ticks: 240,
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
	/** The good zone's half, at this speed. */
	readonly band: number;
	/** A balloon's size before it is blown up. */
	readonly from: number;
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
export function inflaPrecision(size: number, target: number, band: number): number {
	return 1000 - div(abs(size - target) * 1000, band);
}

export const infla: Microgame<InflaState> = {
	id: 'infla',

	ticks: (_level, speed) => scale(INFLA.ticks, speed),

	init(seed: number, level: Level, speed: number): InflaState {
		const next = splitmix32(seed);
		const targets: number[] = [];
		for (let k = 0; k < (level === 3 ? 2 : 1); k++) {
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
				// Letting go decides the balloon: in the zone it passes, short of it it goes flat.
				held = false;
				const target = s.targets[n] ?? 0;
				if (size < target - s.band) {
					status = INFLA_SHORT;
				} else {
					score += inflaPrecision(size, target, s.band);
					n += 1;
					if (n >= s.targets.length) status = INFLA_PASSED;
					else size = s.from;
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

	outcome(s) {
		const passed = s.status === INFLA_PASSED;
		return { passed, precision: passed ? div(s.score, s.targets.length) : 0 };
	},

	fields: (s) => [
		s.tick,
		s.band,
		s.from,
		s.n,
		s.size,
		s.vel,
		s.held ? 1 : 0,
		s.status,
		s.score,
		...s.targets,
	],
};
