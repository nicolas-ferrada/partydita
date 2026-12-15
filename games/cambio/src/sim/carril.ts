// Carril ("¡Esquiva!"): you ride a bike down a road of two lanes, and obstacles come at you, one
// after the other, each in one lane. A tap moves you to the other lane: be in the other lane from
// the moment one reaches you until it's past, or you crash into it. The obstacles come as long as
// the play lasts: the goal is every one but the last, and the last one, past the goal, is a point
// (goal.ts); it always comes in the other lane than the one before, so it asks for a move. The first
// one always comes in your lane, and at least one other of the goal's in the other, so doing
// nothing, or moving once and staying, never passes; nor does mashing, since an obstacle takes
// longer to pass than a mash stays in a lane. Level 1: 3 obstacles, the goal 2. Level 2: 4, closer
// together, the goal 3. Level 3: 4, each in the other lane than the one before, so each asks for a
// move. They come faster at higher speeds.
//
// Times are in ticks: when each obstacle reaches you, and how long it takes to go past you.
import { goalScore, outcomeOf } from './goal.ts';
import { abs, div, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const CARRIL = {
	/** When the first obstacle reaches you, in ticks at ×1.0. */
	first: 50,
	/** The ticks between one obstacle and the next at ×1.0, from `gapMin` to `gapMax`, by level. */
	gapMin: [60, 52, 52],
	gapMax: [78, 58, 56],
	/** How many obstacles come, by level: as many as fit in the play. The goal is all but the last. */
	count: [3, 4, 4],
	/** The ticks an obstacle takes to go past you at ×1.0: in its lane all along, you crash. */
	span: 15,
	/** Play time in ticks at ×1.0, at every level: 4 s. */
	ticks: 240,
} as const;

/** Still riding; every obstacle dodged; crashed into one. */
export const CARRIL_RIDING: number = 0;
export const CARRIL_CLEARED: number = 1;
export const CARRIL_CRASHED: number = 2;

export interface CarrilState {
	readonly tick: number;
	/** When each obstacle reaches you, in order, and its lane (0: the one you start in, 1: the other). */
	readonly at: readonly number[];
	readonly lanes: readonly number[];
	/** The obstacles the goal asks for: all but the last. */
	readonly goal: number;
	/** The ticks an obstacle takes to go past you, at this speed. */
	readonly span: number;
	/** Your lane, and the tick you last moved to it (-1: not yet). */
	readonly lane: number;
	readonly movedAt: number;
	/** The next obstacle not yet past you (an index of `at`): those dodged so far. */
	readonly next: number;
	readonly status: number;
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

/** How close to the middle of its window [lo]–[hi] a move at [tick] was: 1000 right there, 0 at an end. */
export function carrilPrecision(tick: number, lo: number, hi: number): number {
	const half = div(hi - lo, 2);
	return 1000 - div(abs(tick - (lo + half)) * 1000, half + 1);
}

export const carril: Microgame<CarrilState> = {
	id: 'carril',
	control: 'tap',

	ticks: (_level, speed) => scale(CARRIL.ticks, speed),

	init(seed: number, level: Level, speed: number): CarrilState {
		const next = splitmix32(seed);
		const count = CARRIL.count[level - 1] ?? 3;
		const goal = count - 1;
		const at: number[] = [];
		const lanes: number[] = [];
		let when = CARRIL.first;
		let lane = 0;
		let moved = false;
		for (let k = 0; k < count; k++) {
			if (k > 0) {
				when += between(next, CARRIL.gapMin[level - 1] ?? 60, CARRIL.gapMax[level - 1] ?? 78);
				// Level 3 and past the goal: each in the other lane. Before, the goal's last one if none
				// did, and else two in three.
				const other =
					level === 3 || k >= goal || (k === goal - 1 && !moved) || between(next, 0, 2) > 0;
				if (other) {
					lane = 1 - lane;
					moved = true;
				}
			}
			at.push(scale(when, speed));
			lanes.push(lane);
		}
		return {
			tick: 0,
			at,
			lanes,
			goal,
			span: scale(CARRIL.span, speed),
			lane: 0,
			movedAt: -1,
			next: 0,
			status: CARRIL_RIDING,
			score: 0,
		};
	},

	step(s: CarrilState, input: readonly Kind[]): CarrilState {
		if (s.status !== CARRIL_RIDING) return s;
		let lane = s.lane;
		for (const kind of input) if (kind === 'down') lane = 1 - lane;
		// Two taps on one tick move you nowhere: only a move that lands in the other lane counts.
		const movedAt = lane !== s.lane ? s.tick : s.movedAt;
		let { next, status, score } = s;
		const at = s.at[next];
		if (at !== undefined && s.tick >= at) {
			if (lane === s.lanes[next]) {
				status = CARRIL_CRASHED;
			} else {
				if (s.tick === at && carrilForced(s, next)) {
					const { lo, hi } = carrilWindow(s, next);
					score = goalScore(score, next, s.goal, carrilPrecision(movedAt, lo, hi));
				}
				if (s.tick === at + s.span - 1) {
					next += 1;
					if (next >= s.at.length) status = CARRIL_CLEARED;
				}
			}
		}
		return { ...s, tick: s.tick + 1, lane, movedAt, next, status, score };
	},

	done: (s) => s.status !== CARRIL_RIDING,

	outcome(s) {
		let moves = 0;
		for (let k = 0; k < s.goal; k++) if (carrilForced(s, k)) moves += 1;
		return outcomeOf(carril.tally(s), div(s.score, moves));
	},

	tally: (s) => ({ goal: s.goal, cleared: s.next }),

	fields: (s) => [
		s.tick,
		s.goal,
		s.span,
		s.lane,
		s.movedAt,
		s.next,
		s.status,
		s.score,
		...s.at,
		...s.lanes,
	],
};
