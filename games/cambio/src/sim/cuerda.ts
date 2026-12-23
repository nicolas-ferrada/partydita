// La cuerda ("¡Salta!"): two kids turn a rope, and you tap to jump each time it passes under your
// feet. A jump lasts a while in the air, so tapping a little early clears it too; on the ground when
// it passes, you get tangled: a miss, and the rope stops for a moment and turns on. After landing you
// need a moment before the next jump, and tapping in that moment starts it over: mashing never works.
// The rope turns as long as the play lasts. The goal is its first passes; then each one more is a
// point (goal.ts). Level 2: a quicker rope, and one pass more in the goal. Level 3: the same, with
// one slow turn among the goal's that changes the rhythm. The rope turns faster at higher speeds, but
// a turn is never shorter than a jump, the wait after it and a little more: jumping each time in the
// middle of the time there is, the next jump always has 300 ms or more.
//
// The passes are in the rope's own ticks (`clock`), which hold still with it after a miss.
import { goalScore, hurting, missOf, outcomeOf } from './goal.ts';
import { abs, div, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame, Playing } from './types.ts';

export const CUERDA = {
	/** When the rope first passes, at level 1 and from level 2, in ticks at ×1.0. */
	first: 70,
	firstQuick: 54,
	/** Every how long it comes back at ×1.0, at level 1 and from level 2. Level 3's slow turn is half again as long. */
	period: 54,
	periodQuick: 48,
	/** The passes the goal asks for, by level. */
	goal: [3, 4, 4],
	/** A jump's ticks in the air at ×1.0, and never fewer than `airMin` (300 ms), whatever the speed. */
	air: 22,
	airMin: 18,
	/** After landing, the ticks before the next jump, at ×1.0. */
	lag: 14,
	/**
	 * A turn is at least a jump, its wait and these ticks: a jump started in the middle of the ticks
	 * it had leaves the next one 2 × spare + 1 of them, 19 (300 ms or more).
	 */
	spare: 9,
	/** Play time in ticks at ×1.0, at every level: 6 s. */
	ticks: 360,
} as const;

export interface CuerdaState extends Playing {
	/** The rope's own ticks: the play's, less the pauses after a miss. */
	readonly clock: number;
	/** When the rope passes under the feet, in its ticks: every pass that fits in the play. */
	readonly passes: readonly number[];
	/** The passes the goal asks for. */
	readonly goal: number;
	/** A jump's ticks in the air, and the wait after landing, at this speed. */
	readonly airTicks: number;
	readonly lagTicks: number;
	/** The next pass (an index of `passes`), and those cleared so far. */
	readonly next: number;
	readonly cleared: number;
	/** Ticks left in the air (0: on the ground), and ticks left before jumping again. */
	readonly up: number;
	readonly wait: number;
	/** When the last jump started, in the rope's ticks (-1: none yet). */
	readonly jumpAt: number;
	/** The precision of the goal's passes, added up. */
	readonly score: number;
}

/** How close to the top of a jump started at [jumpAt] the rope passed at [clock]: 1000 right there. */
export function cuerdaPrecision(clock: number, jumpAt: number, airTicks: number): number {
	const half = div(airTicks, 2);
	return 1000 - div(abs(clock - (jumpAt + half)) * 1000, half + 1);
}

export const cuerda: Microgame<CuerdaState> = {
	id: 'cuerda',

	ticks: (_level, speed) => scale(CUERDA.ticks, speed),

	init(seed: number, level: Level, speed: number): CuerdaState {
		const next = splitmix32(seed);
		const ticks = cuerda.ticks(level, speed);
		const scaledAir = scale(CUERDA.air, speed);
		const air = scaledAir < CUERDA.airMin ? CUERDA.airMin : scaledAir;
		const lag = scale(CUERDA.lag, speed);
		const goal = CUERDA.goal[level - 1] ?? 3;
		const shortest = air + lag + CUERDA.spare;
		const scaledTurn = scale(level === 1 ? CUERDA.period : CUERDA.periodQuick, speed);
		const turn = scaledTurn < shortest ? shortest : scaledTurn;
		// Level 3's slow turn comes between two of the goal's passes.
		const slowAfter = level === 3 ? between(next, 1, goal - 2) : -1;
		const passes: number[] = [];
		let at = scale(level === 1 ? CUERDA.first : CUERDA.firstQuick, speed);
		for (let k = 0; at < ticks; k++) {
			passes.push(at);
			at += k === slowAfter ? turn + div(turn, 2) : turn;
		}
		return {
			tick: 0,
			missed: false,
			hurt: 0,
			clock: 0,
			passes,
			goal,
			airTicks: air,
			lagTicks: lag,
			next: 0,
			cleared: 0,
			up: 0,
			wait: 0,
			jumpAt: -1,
			score: 0,
		};
	},

	step(s: CuerdaState, input: readonly Kind[]): CuerdaState {
		if (cuerda.done(s)) return s;
		if (s.hurt > 0) return hurting(s);
		let { next, cleared, up, wait, jumpAt, score } = s;
		for (const kind of input) {
			if (kind !== 'down') continue;
			if (up === 0 && wait === 0) {
				up = s.airTicks;
				jumpAt = s.clock;
			} else if (up === 0) {
				wait = s.lagTicks; // too soon after landing: the wait starts over
			}
		}
		const now = { ...s, tick: s.tick + 1, clock: s.clock + 1 };
		if (s.passes[next] === s.clock) {
			next += 1;
			if (up === 0) return { ...now, next, wait: 0, ...missOf(s, cuerda.tally(s)) };
			score = goalScore(score, cleared, s.goal, cuerdaPrecision(s.clock, jumpAt, s.airTicks));
			cleared += 1;
		}
		if (up > 0) {
			up -= 1;
			if (up === 0) wait = s.lagTicks;
		} else if (wait > 0) {
			wait -= 1;
		}
		return { ...now, next, cleared, up, wait, jumpAt, score };
	},

	done: (s) => s.next >= s.passes.length,

	outcome: (s) => outcomeOf(cuerda.tally(s), s.missed, div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.cleared }),

	fields: (s) => [
		s.tick,
		s.missed ? 1 : 0,
		s.hurt,
		s.clock,
		s.goal,
		s.airTicks,
		s.lagTicks,
		s.next,
		s.cleared,
		s.up,
		s.wait,
		s.jumpAt,
		s.score,
		...s.passes,
	],
};
