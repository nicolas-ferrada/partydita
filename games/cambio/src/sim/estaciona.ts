// Estaciona ("¡Frena!"): the car drives toward a space between two parked cars. One tap brakes,
// and it skids a stretch before it stops: it has to stop inside the lines. Past them, it crashes
// into the car ahead. It goes faster at higher speeds. Level 2: it speeds up as it goes, and the
// space moves. Level 3: the space is shorter.
//
// Positions are in millionths of the stage: the car's front, from where it starts.
import { abs, div, fasterSquared, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const ESTACIONA = {
	/** Level 1's speed per tick at ×1.0, which stays the same. */
	v1: 4_000,
	/** From level 2: the speed it starts with at ×1.0, and what it gains each tick until it brakes. */
	v2: 2_500,
	acc: 8,
	/** What braking takes off the speed each tick, at ×1.0. */
	decel: 100,
	/** The space's middle at level 1. */
	mark: 750_000,
	/** From level 2, the middle is `markMin` + a multiple of `markStep`. */
	markMin: 650_000,
	markStep: 10_000,
	markSteps: 17,
	/** Half the space: levels 1 and 2, and level 3. */
	half: 75_000,
	halfShort: 66_000,
	/** Play time in ticks at ×1.0: 4 s at level 1, and 6 s from level 2, where it starts slow. */
	ticks: 240,
	ticksLong: 360,
} as const;

/** Still moving; stopped inside the lines; crashed into the car ahead; stopped short of the space. */
export const ESTACIONA_MOVING: number = 0;
export const ESTACIONA_PARKED: number = 1;
export const ESTACIONA_CRASHED: number = 2;
export const ESTACIONA_SHORT: number = 3;

export interface EstacionaState {
	readonly tick: number;
	readonly pos: number;
	readonly vel: number;
	/** What it gains each tick while it doesn't brake (0 at level 1). */
	readonly acc: number;
	readonly decel: number;
	readonly braking: boolean;
	readonly status: number;
	/** The space's middle, and half its length. */
	readonly mark: number;
	readonly half: number;
}

/** How close to the middle it stopped: 1000 right on it, 0 at a line. */
export function estacionaPrecision(pos: number, mark: number, half: number): number {
	return 1000 - div(abs(pos - mark) * 1000, half);
}

export const estaciona: Microgame<EstacionaState> = {
	id: 'estaciona',

	ticks: (level, speed) => scale(level === 1 ? ESTACIONA.ticks : ESTACIONA.ticksLong, speed),

	init(seed: number, level: Level, speed: number): EstacionaState {
		const next = splitmix32(seed);
		const mark =
			level === 1
				? ESTACIONA.mark
				: ESTACIONA.markMin + ESTACIONA.markStep * between(next, 0, ESTACIONA.markSteps);
		return {
			tick: 0,
			pos: 0,
			vel: faster(level === 1 ? ESTACIONA.v1 : ESTACIONA.v2, speed),
			acc: level === 1 ? 0 : fasterSquared(ESTACIONA.acc, speed),
			decel: fasterSquared(ESTACIONA.decel, speed),
			braking: false,
			status: ESTACIONA_MOVING,
			mark,
			half: level === 3 ? ESTACIONA.halfShort : ESTACIONA.half,
		};
	},

	step(s: EstacionaState, input: readonly Kind[]): EstacionaState {
		if (s.status !== ESTACIONA_MOVING) return s;
		const braking = s.braking || input.includes('down');
		let vel = braking ? s.vel - s.decel : s.vel + s.acc;
		if (vel < 0) vel = 0;
		const pos = s.pos + vel;
		let status = ESTACIONA_MOVING;
		if (pos > s.mark + s.half) status = ESTACIONA_CRASHED;
		else if (braking && vel === 0) {
			status = pos >= s.mark - s.half ? ESTACIONA_PARKED : ESTACIONA_SHORT;
		}
		return { ...s, tick: s.tick + 1, pos, vel, braking, status };
	},

	done: (s) => s.status !== ESTACIONA_MOVING,

	outcome(s) {
		const passed = s.status === ESTACIONA_PARKED;
		return { passed, precision: passed ? estacionaPrecision(s.pos, s.mark, s.half) : 0 };
	},

	fields: (s) => [s.tick, s.pos, s.vel, s.acc, s.decel, s.braking ? 1 : 0, s.status, s.mark, s.half],
};
