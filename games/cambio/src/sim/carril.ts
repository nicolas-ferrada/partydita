// Carril ("¡Esquiva!"): you ride a bike down a road of two lanes, and obstacles come at you, one
// after the other, each in one lane. A tap moves you to the other lane: be in the other lane from
// the moment one reaches you until it's past, or you crash into it: a miss, and it's knocked off the
// road, which stops for a moment and goes on. The obstacles come as long as the play lasts. The goal
// is the first ones; then each one more dodged is a point (goal.ts), and each comes in the other lane
// than the one before, so it asks for a move. The first one always comes in your lane, and at least
// one other of the goal's in the other, so doing nothing, or moving once and staying, never passes;
// nor does mashing, since an obstacle takes longer to pass than a mash stays in a lane. Level 2: they
// come closer together, and the goal is one more. Level 3: each in the other lane than the one before
// from the start. They come faster at higher speeds.
//
// Times are in the road's own ticks (`clock`), which hold still with it after a miss: when each
// obstacle reaches you, and how long it takes to go past you.
import { goalScore, hurting, missOf, outcomeOf } from './goal.ts';
import { abs, div, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame, Playing } from './types.ts';

export const CARRIL = {
	/** When the first obstacle reaches you, in ticks at ×1.0. */
	first: 70,
	/** The ticks between one obstacle and the next at ×1.0, from `gapMin` to `gapMax`, by level. */
	gapMin: [60, 52, 52],
	gapMax: [78, 58, 56],
	/** The obstacles the goal asks for, by level. */
	goal: [3, 4, 4],
	/** The ticks an obstacle takes to go past you at ×1.0: in its lane all along, you crash. */
	span: 15,
	/** Play time in ticks at ×1.0, at every level: 6 s. */
	ticks: 360,
} as const;

export interface CarrilState extends Playing {
	/** The road's own ticks: the play's, less the pauses after a miss. */
	readonly clock: number;
	/** When each obstacle reaches you, in the road's ticks, and its lane (0: the one you start in, 1: the other): every one that fits in the play. */
	readonly at: readonly number[];
	readonly lanes: readonly number[];
	/** The obstacles the goal asks for. */
	readonly goal: number;
	/** The ticks an obstacle takes to go past you, at this speed. */
	readonly span: number;
	/** Your lane, and when you last moved to it, in the road's ticks (-1: not yet). */
	readonly lane: number;
	readonly movedAt: number;
	/** The next obstacle not yet past you (an index of `at`), and those dodged so far. */
	readonly next: number;
	readonly cleared: number;
	/** The precision of each move the goal's obstacles asked for, added up. */
	readonly score: number;
}

/** Obstacle [k] asks for a move: it comes in the lane you dodged the one before it in. */
export const carrilForced = (s: CarrilState, k: number): boolean =>
	k === 0 || s.lanes[k] !== s.lanes[k - 1];

/**
 * The ticks a move for obstacle [k] may happen at, both ends included: once the one before it is
 * past you (from the start, for the first), and until it reaches you.
 */
export function carrilWindow(s: CarrilState, k: number): { lo: number; hi: number } {
	return { lo: k === 0 ? 0 : (s.at[k - 1] ?? 0) + s.span, hi: s.at[k] ?? 0 };
}

/** How close to the middle of its window [lo]–[hi] a move at [clock] was: 1000 right there, 0 at an end. */
export function carrilPrecision(clock: number, lo: number, hi: number): number {
	const half = div(hi - lo, 2);
	return 1000 - div(abs(clock - (lo + half)) * 1000, half + 1);
}

export const carril: Microgame<CarrilState> = {
	id: 'carril',

	ticks: (_level, speed) => scale(CARRIL.ticks, speed),

	init(seed: number, level: Level, speed: number): CarrilState {
		const next = splitmix32(seed);
		const goal = CARRIL.goal[level - 1] ?? 3;
		const span = scale(CARRIL.span, speed);
		const ticks = carril.ticks(level, speed);
		const at: number[] = [];
		const lanes: number[] = [];
		let when: number = CARRIL.first;
		let lane = 0;
		let moved = false;
		// Every one that is past you before the time is up.
		for (let k = 0; scale(when, speed) + span <= ticks; k++) {
			at.push(scale(when, speed));
			lanes.push(lane);
			when += between(next, CARRIL.gapMin[level - 1] ?? 60, CARRIL.gapMax[level - 1] ?? 78);
			// The next one, in the other lane: at level 3 and past the goal, always; before, the goal's last
			// one if none did, and else two in three.
			const other = level === 3 || k + 1 >= goal || (k + 1 === goal - 1 && !moved) || between(next, 0, 2) > 0;
			if (other) {
				lane = 1 - lane;
				moved = true;
			}
		}
		return {
			tick: 0,
			missed: false,
			hurt: 0,
			clock: 0,
			at,
			lanes,
			goal,
			span,
			lane: 0,
			movedAt: -1,
			next: 0,
			cleared: 0,
			score: 0,
		};
	},

	step(s: CarrilState, input: readonly Kind[]): CarrilState {
		if (carril.done(s)) return s;
		if (s.hurt > 0) return hurting(s);
		let lane = s.lane;
		for (const kind of input) if (kind === 'down') lane = 1 - lane;
		// Two taps on one tick move you nowhere: only a move that lands in the other lane counts.
		const movedAt = lane !== s.lane ? s.clock : s.movedAt;
		let { next, cleared, score } = s;
		const now = { ...s, tick: s.tick + 1, clock: s.clock + 1, lane, movedAt };
		const at = s.at[next] ?? 0;
		if (s.clock >= at) {
			if (lane === s.lanes[next]) return { ...now, next: next + 1, ...missOf(s, carril.tally(s)) };
			if (s.clock === at && carrilForced(s, next)) {
				const { lo, hi } = carrilWindow(s, next);
				score = goalScore(score, cleared, s.goal, carrilPrecision(movedAt, lo, hi));
			}
			if (s.clock === at + s.span - 1) {
				next += 1;
				cleared += 1;
			}
		}
		return { ...now, next, cleared, score };
	},

	done: (s) => s.next >= s.at.length,

	outcome(s) {
		let moves = 0;
		for (let k = 0; k < s.goal; k++) if (carrilForced(s, k)) moves += 1;
		return outcomeOf(carril.tally(s), s.missed, div(s.score, moves));
	},

	tally: (s) => ({ goal: s.goal, cleared: s.cleared }),

	fields: (s) => [
		s.tick,
		s.missed ? 1 : 0,
		s.hurt,
		s.clock,
		s.goal,
		s.span,
		s.lane,
		s.movedAt,
		s.next,
		s.cleared,
		s.score,
		...s.at,
		...s.lanes,
	],
};
