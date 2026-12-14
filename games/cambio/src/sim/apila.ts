// Apila ("¡Suelta!"): a crane carries a box back and forth over the tower, and a tap lets it go. It
// falls straight down: if it lands at least half on the box below (the first, on the tower's
// base), it stays, and the next box comes in from the other side; if not, it falls off. Three
// boxes are the goal; then the boxes keep coming until the time is up, and each one that stays is a
// point (goal.ts). The first comes in from either side. Once a box is let go, taps do nothing until
// the next one hangs, and a tap as a box comes in lets it go far from the tower: mashing never
// works. The boxes move faster at higher speeds, and past ×1.5 they widen (`roomy`). Level 2:
// narrower boxes. Level 3: the tower sways, more the higher it is up to the goal's third box, so the
// box below moves too; it starts to either side.
//
// Positions are in millionths of the stage, across: a box's middle. A box landed on the tower keeps
// its place in the tower; the tower's sway, at level 3, moves it from there.
import { goalScore, outcomeOf } from './goal.ts';
import { abs, div, faster, roomy, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const APILA = {
	/** The boxes the goal asks for. */
	goal: 3,
	/** The tower's base, in the middle of the stage. */
	base: 500_000,
	/** Where a box turns back: it comes in at one end, and the next box at the other. */
	left: 180_000,
	right: 820_000,
	/** How far a box moves each tick at ×1.0. */
	v: 5_500,
	/** Half a box's width, at level 1 and from level 2 (up to ×1.5): a box stays if its middle lands this close to the one below's. */
	half: 120_000,
	halfNarrow: 100_000,
	/** Level 3's sway: how far the tower's third box (and any above it) goes to each side, and its period in ticks at ×1.0. */
	sway: 45_000,
	swayTicks: 120,
	/** The ticks a box falls for at ×1.0, and between one landing and the next box hanging. */
	fall: 14,
	pause: 6,
	/** Play time in ticks at ×1.0: 6 s at every level. */
	ticks: 360,
} as const;

/** Still being played; a box fell off. */
export const APILA_PLAYING: number = 0;
export const APILA_FELL: number = 1;

export interface ApilaState {
	readonly tick: number;
	/** How far a box moves each tick, half its width, and its fall's and pause's ticks, at this speed. */
	readonly v: number;
	readonly half: number;
	readonly fallTicks: number;
	readonly pauseTicks: number;
	/** The sway at the tower's third box (0: none; below 0, it starts to the left), and its period in ticks. */
	readonly sway: number;
	readonly swayTicks: number;
	/** The end the first box comes in at: 0 the left, 1 the right. */
	readonly side: number;
	/** The boxes the goal asks for. */
	readonly goal: number;
	/** Each landed box's place in the tower, from the bottom. */
	readonly placed: readonly number[];
	/** When the box being played started hanging, or will. */
	readonly from: number;
	/** Where the falling box was let go, and its ticks left in the air (0: not falling). */
	readonly dropX: number;
	readonly falling: number;
	readonly status: number;
	/** The precision of the goal's boxes, added up. */
	readonly score: number;
}

/** How far the tower's sway takes a box at [height] (1: the first box) at [tick], across: no further than the third. */
export function apilaSway(s: ApilaState, height: number, tick: number): number {
	if (s.sway === 0) return 0;
	// A triangle wave from the middle: a quarter of a period in, it starts there, going right (or
	// left, for a sway below 0).
	const half = div(s.swayTicks, 2);
	const phase = (tick + div(s.swayTicks, 4)) % s.swayTicks;
	const up = phase < half ? phase : s.swayTicks - phase;
	const h = height < APILA.goal ? height : APILA.goal;
	return div((div(2 * s.sway * up, half) - s.sway) * h, APILA.goal);
}

/** Where box [k] (from 0) is at [tick] while it hangs, having started at [from]: back and forth. */
export function apilaHanging(s: ApilaState, k: number, from: number, tick: number): number {
	const width = APILA.right - APILA.left;
	const went = ((tick - from) * s.v) % (2 * width);
	const along = went <= width ? went : 2 * width - went;
	return (k + s.side) % 2 === 0 ? APILA.left + along : APILA.right - along;
}

/** Where the top of the tower is at [tick]: the last box landed, or the base. */
export function apilaTop(s: ApilaState, tick: number): number {
	const n = s.placed.length;
	return n === 0 ? APILA.base : (s.placed[n - 1] ?? 0) + apilaSway(s, n, tick);
}

/** How close to the middle of the box below a box landed: 1000 right on it, 0 half off it. */
export function apilaPrecision(off: number, half: number): number {
	return 1000 - div(off * 1000, half);
}

export const apila: Microgame<ApilaState> = {
	id: 'apila',

	ticks: (_level, speed) => scale(APILA.ticks, speed),

	init(seed: number, level: Level, speed: number): ApilaState {
		const next = splitmix32(seed);
		const side = between(next, 0, 1);
		const toLeft = between(next, 0, 1) === 1;
		return {
			tick: 0,
			v: faster(APILA.v, speed),
			half: roomy(level === 1 ? APILA.half : APILA.halfNarrow, speed),
			fallTicks: scale(APILA.fall, speed),
			pauseTicks: scale(APILA.pause, speed),
			sway: level !== 3 ? 0 : toLeft ? -APILA.sway : APILA.sway,
			swayTicks: scale(APILA.swayTicks, speed),
			side,
			goal: APILA.goal,
			placed: [],
			from: 0,
			dropX: 0,
			falling: 0,
			status: APILA_PLAYING,
			score: 0,
		};
	},

	step(s: ApilaState, input: readonly Kind[]): ApilaState {
		if (s.status !== APILA_PLAYING) return s;
		const k = s.placed.length;
		let { dropX, falling, status, score, from } = s;
		let placed = s.placed;
		if (falling === 0 && s.tick >= from && input.includes('down')) {
			dropX = apilaHanging(s, k, from, s.tick);
			falling = s.fallTicks;
		}
		if (falling > 0) {
			falling -= 1;
			if (falling === 0) {
				// It lands: on the box below if at least half of it is over it, or off the tower.
				const off = abs(dropX - apilaTop(s, s.tick));
				if (off > s.half) {
					status = APILA_FELL;
				} else {
					score = goalScore(score, k, s.goal, apilaPrecision(off, s.half));
					placed = [...placed, dropX - apilaSway(s, k + 1, s.tick)];
					from = s.tick + 1 + s.pauseTicks;
				}
			}
		}
		return { ...s, tick: s.tick + 1, placed, from, dropX, falling, status, score };
	},

	done: (s) => s.status !== APILA_PLAYING,

	outcome: (s) => outcomeOf(apila.tally(s), div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.placed.length }),

	fields: (s) => [
		s.tick,
		s.v,
		s.half,
		s.fallTicks,
		s.pauseTicks,
		s.sway,
		s.swayTicks,
		s.side,
		s.goal,
		s.from,
		s.dropX,
		s.falling,
		s.status,
		s.score,
		...s.placed,
	],
};
