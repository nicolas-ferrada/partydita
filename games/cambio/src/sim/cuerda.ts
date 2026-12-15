// La cuerda ("¡Salta!"): two kids turn a rope, and you tap to jump each time it passes under your
// feet. A jump lasts a while in the air, so tapping a little early clears it too; on the ground when
// it passes, you get tangled. After landing you need a moment before the next jump, and tapping in
// that moment starts it over: mashing never works. The rope turns as long as the play lasts, as many
// times as fit: the goal is every pass but the last, and the last one is a point (goal.ts). Level 1:
// 4 passes at ×1.0. Level 2: a quicker rope, 5 at ×1.0. Level 3: the same, with one slow turn in the
// middle that changes the rhythm. The rope turns faster at higher speeds, but a turn is never
// shorter than a jump, the wait after it and a little more: jumping each time in the middle of the
// time there is, the next jump always has 300 ms or more. So the fastest blocks fit fewer jumps in
// their seconds: 3, the goal 2.
import { goalScore, outcomeOf } from './goal.ts';
import { abs, div, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const CUERDA = {
	/** When the rope first passes, at level 1 and from level 2, in ticks at ×1.0. */
	first: 60,
	firstQuick: 40,
	/** Every how long it comes back at ×1.0, at level 1 and from level 2. Level 3's slow turn is half again as long. */
	period: 54,
	periodQuick: 44,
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
	/** Play time in ticks at ×1.0, at every level: 4 s. */
	ticks: 240,
} as const;

/** Still being played; every pass cleared; tangled. */
export const CUERDA_PLAYING: number = 0;
export const CUERDA_CLEARED: number = 1;
export const CUERDA_TANGLED: number = 2;

export interface CuerdaState {
	readonly tick: number;
	/** The ticks at which the rope passes under the feet: every one that fits in the play. */
	readonly passes: readonly number[];
	/** The passes the goal asks for: all but the last. */
	readonly goal: number;
	/** A jump's ticks in the air, and the wait after landing, at this speed. */
	readonly airTicks: number;
	readonly lagTicks: number;
	/** The next pass (an index of `passes`): those cleared so far. */
	readonly next: number;
	/** Ticks left in the air (0: on the ground), and ticks left before jumping again. */
	readonly up: number;
	readonly wait: number;
	/** When the last jump started (-1: none yet). */
	readonly jumpAt: number;
	readonly status: number;
	/** The precision of the goal's passes, added up. */
	readonly score: number;
}

/** How close to the top of a jump started at [jumpAt] the rope passed at [tick]: 1000 right there. */
export function cuerdaPrecision(tick: number, jumpAt: number, airTicks: number): number {
	const half = div(airTicks, 2);
	return 1000 - div(abs(tick - (jumpAt + half)) * 1000, half + 1);
}

export const cuerda: Microgame<CuerdaState> = {
	id: 'cuerda',
	control: 'tap',

	ticks: (_level, speed) => scale(CUERDA.ticks, speed),

	init(seed: number, level: Level, speed: number): CuerdaState {
		const next = splitmix32(seed);
		const ticks = scale(CUERDA.ticks, speed);
		const scaledAir = scale(CUERDA.air, speed);
		const air = scaledAir < CUERDA.airMin ? CUERDA.airMin : scaledAir;
		const lag = scale(CUERDA.lag, speed);
		const first = scale(level === 1 ? CUERDA.first : CUERDA.firstQuick, speed);
		const shortest = air + lag + CUERDA.spare;
		const scaledTurn = scale(level === 1 ? CUERDA.period : CUERDA.periodQuick, speed);
		const turn = scaledTurn < shortest ? shortest : scaledTurn;
		// Level 3's slow turn comes between two passes, so it needs 3 of them.
		const slow = level === 3 ? div(turn, 2) : 0;
		let count = 1;
		while (first + count * turn + (count >= 2 ? slow : 0) < ticks) count += 1;
		const slowAfter = slow > 0 && count >= 3 ? between(next, 1, count - 2) : -1;
		const passes: number[] = [];
		let at = first;
		for (let k = 0; k < count; k++) {
			passes.push(at);
			at += k === slowAfter ? turn + slow : turn;
		}
		return {
			tick: 0,
			passes,
			goal: count - 1,
			airTicks: air,
			lagTicks: lag,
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
				score = goalScore(score, next, s.goal, cuerdaPrecision(s.tick, jumpAt, s.airTicks));
				next += 1;
				if (next >= s.passes.length) status = CUERDA_CLEARED;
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

	outcome: (s) => outcomeOf(cuerda.tally(s), div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.next }),

	fields: (s) => [
		s.tick,
		s.goal,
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
