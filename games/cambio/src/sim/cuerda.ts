// La cuerda ("¡Salta!"): two kids turn a rope, and you tap to jump each time it passes under your
// feet. A jump lasts a while in the air, so tapping a little early clears it too; on the ground when
// it passes, you get tangled. After landing you need a moment before the next jump, and tapping in
// that moment starts it over: mashing never works. Level 1: 3 or 4 jumps. Level 2: 5 or 6. Level 3:
// 5 or 6, with one slow turn in the middle that changes the rhythm. The rope turns faster at higher
// speeds.
import { abs, div, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const CUERDA = {
	/** When the rope first passes, and every how long it comes back, in ticks at ×1.0. */
	first: 60,
	period: 54,
	/** Level 3's slow turn. */
	slow: 81,
	/** A jump's ticks in the air at ×1.0, and never fewer than `airMin`, whatever the speed. */
	air: 22,
	airMin: 18,
	/** After landing, the ticks before the next jump, at ×1.0. */
	lag: 16,
	/** Play time in ticks at ×1.0: 4 s at level 1, 6 s from level 2. */
	ticks: 240,
	ticksLong: 360,
} as const;

/** Still being played; every pass cleared; tangled. */
export const CUERDA_PLAYING: number = 0;
export const CUERDA_PASSED: number = 1;
export const CUERDA_TANGLED: number = 2;

export interface CuerdaState {
	readonly tick: number;
	/** The ticks at which the rope passes under the feet. */
	readonly passes: readonly number[];
	/** A jump's ticks in the air, and the wait after landing, at this speed. */
	readonly airTicks: number;
	readonly lagTicks: number;
	/** The next pass (an index of `passes`). */
	readonly next: number;
	/** Ticks left in the air (0: on the ground), and ticks left before jumping again. */
	readonly up: number;
	readonly wait: number;
	/** When the last jump started (-1: none yet). */
	readonly jumpAt: number;
	readonly status: number;
	/** The precision of the passes cleared, added up. */
	readonly score: number;
}

/** How close to the top of a jump started at [jumpAt] the rope passed at [tick]: 1000 right there. */
export function cuerdaPrecision(tick: number, jumpAt: number, airTicks: number): number {
	const half = div(airTicks, 2);
	return 1000 - div(abs(tick - (jumpAt + half)) * 1000, half + 1);
}

export const cuerda: Microgame<CuerdaState> = {
	id: 'cuerda',

	ticks: (level, speed) => scale(level === 1 ? CUERDA.ticks : CUERDA.ticksLong, speed),

	init(seed: number, level: Level, speed: number): CuerdaState {
		const next = splitmix32(seed);
		const count = level === 1 ? between(next, 3, 4) : between(next, 5, 6);
		// Level 3: the turn after one of the middle passes is slow.
		const slowAfter = level === 3 ? between(next, 1, count - 2) : -1;
		const passes: number[] = [];
		let at = CUERDA.first;
		for (let k = 0; k < count; k++) {
			passes.push(scale(at, speed));
			at += k === slowAfter ? CUERDA.slow : CUERDA.period;
		}
		const air = scale(CUERDA.air, speed);
		return {
			tick: 0,
			passes,
			airTicks: air < CUERDA.airMin ? CUERDA.airMin : air,
			lagTicks: scale(CUERDA.lag, speed),
			next: 0,
			up: 0,
			wait: 0,
			jumpAt: -1,
			status: CUERDA_PLAYING,
			score: 0,
		};
	},

	step(s: CuerdaState, input: readonly Kind[]): CuerdaState {
		if (s.status !== CUERDA_PLAYING) return s;
		let { next, up, wait, jumpAt, status, score } = s;
		for (const kind of input) {
			if (kind !== 'down') continue;
			if (up === 0 && wait === 0) {
				up = s.airTicks;
				jumpAt = s.tick;
			} else if (up === 0) {
				wait = s.lagTicks; // too soon after landing: the wait starts over
			}
		}
		if (s.passes[next] === s.tick) {
			if (up > 0) {
				score += cuerdaPrecision(s.tick, jumpAt, s.airTicks);
				next += 1;
				if (next >= s.passes.length) status = CUERDA_PASSED;
			} else {
				status = CUERDA_TANGLED;
			}
		}
		if (up > 0) {
			up -= 1;
			if (up === 0) wait = s.lagTicks;
		} else if (wait > 0) {
			wait -= 1;
		}
		return { ...s, tick: s.tick + 1, next, up, wait, jumpAt, status, score };
	},

	done: (s) => s.status !== CUERDA_PLAYING,

	outcome(s) {
		const passed = s.status === CUERDA_PASSED;
		return { passed, precision: passed ? div(s.score, s.passes.length) : 0 };
	},

	fields: (s) => [
		s.tick,
		s.airTicks,
		s.lagTicks,
		s.next,
		s.up,
		s.wait,
		s.jumpAt,
		s.status,
		s.score,
		...s.passes,
	],
};
