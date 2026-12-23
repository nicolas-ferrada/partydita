// Apila ("¡Suelta!"): the tower that is cut. A crane carries a box back and forth over the tower,
// and a tap lets it go. It falls straight down onto the box below (the first, onto the tower's
// base), as wide as it: what overhangs the box below is cut off and falls, and the box keeps only
// what is over it, so the next box is as narrow as that. A box let go close to the middle of the box
// below is perfect: it is not cut, it lands right on it, and from the second perfect in a row it
// grows back a little, never wider than the first box. A box that would keep less than the
// narrowest a box may be (`least`) falls whole, and so does one that lands beside the tower: a miss,
// and another box comes for the same place. Three boxes are the goal; then the boxes keep coming
// until the time is up, and each one that stays is a point (goal.ts). The first comes in from either
// side, and each after it from the other. Once a box is let go, taps do nothing until the next one
// hangs, and a tap as a box comes in lets it go far from the tower: mashing never works. The boxes
// move faster at higher speeds. Level 2: a narrower first box. Level 3: the tower sways, more the
// higher it is up to the goal's third box, so the box below moves too; it starts to either side.
//
// Never under 300 ms: the narrowest box moves past the box below, from touching it on one side to
// touching it on the other, in 300 ms or more, at every level and speed. A box that has been cut a
// lot has less room left to stay; one let go well is never cut.
//
// Positions are in millionths of the stage, across: a box's middle; a box [width] wide spans from
// its middle less half its width, rounded down (`apilaLeft`). A box landed on the tower keeps its
// place in the tower; the tower's sway, at level 3, moves it from there. Times are in the crane's own
// ticks (`clock`), which hold still, the tower too, after a miss.
import { goalScore, hurting, missOf, outcomeOf } from './goal.ts';
import { abs, div, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame, Playing } from './types.ts';

export const APILA = {
	/** The boxes the goal asks for. */
	goal: 3,
	/** The tower's base, in the middle of the stage, as wide as the first box. */
	base: 500_000,
	/** Where a box turns back: it comes in at one end, and the next box at the other. */
	left: 180_000,
	right: 820_000,
	/** How far a box moves each tick at ×1.0. */
	v: 5_500,
	/** The first box's width (and the base's), at level 1 and from level 2. */
	width: 270_000,
	widthNarrow: 240_000,
	/**
	 * The narrowest a box may be at ×1.0, at levels 1 and 2 and at level 3: one the box below takes 300 ms or more to
	 * move past, 9.5 ticks of a box's travel to each side (at level 3, of the box's and the sway's together). Whatever
	 * would be left narrower falls whole. In proportion to the speed, like the travel.
	 */
	least: 52_250,
	leastSwaying: 66_500,
	/** How far from the middle of the box below a box may land and be perfect, at ×1.0: 3 ticks of its travel (50 ms). */
	perfect: 16_500,
	/** The perfects in a row that give width back, from this one on, and how much each gives at ×1.0: 4 ticks of travel. */
	regrowFrom: 2,
	regrow: 22_000,
	/** Level 3's sway: how far the tower's third box (and any above it) goes to each side, and its period in ticks at ×1.0. */
	sway: 45_000,
	swayTicks: 120,
	/** The ticks a box falls for at ×1.0, and between one landing and the next box hanging. */
	fall: 14,
	pause: 6,
	/** Play time in ticks at ×1.0, at every level: 7 s. */
	ticks: 420,
} as const;

export interface ApilaState extends Playing {
	/** The crane's own ticks: the play's, less the pauses after a miss. */
	readonly clock: number;
	/** How far a box moves each tick, and its fall's and pause's ticks, at this speed. */
	readonly v: number;
	readonly fallTicks: number;
	readonly pauseTicks: number;
	/** The first box's width, and the base's. */
	readonly width: number;
	/** The narrowest a box may be: whatever would be left narrower falls whole. */
	readonly least: number;
	/** How far from the middle of the box below a perfect may land, and the width it gives back from the second in a row. */
	readonly perfect: number;
	readonly regrow: number;
	/** The sway at the tower's third box (0: none; below 0, it starts to the left), and its period in ticks. */
	readonly sway: number;
	readonly swayTicks: number;
	/** The end the first box comes in at: 0 the left, 1 the right. */
	readonly side: number;
	/** The boxes the goal asks for. */
	readonly goal: number;
	/** Each landed box's place in the tower (its middle), and its width, from the bottom. */
	readonly placed: readonly number[];
	readonly widths: readonly number[];
	/** When the box being played started hanging, or will, in the crane's ticks. */
	readonly from: number;
	/**
	 * Where the box let go last was (its middle; it falls straight down), and its ticks left in the air (0: not falling).
	 * In the pause after a miss, the one that fell off.
	 */
	readonly dropX: number;
	readonly falling: number;
	/** The precision of the goal's boxes, added up. */
	readonly score: number;
	/** The perfects in a row, the last box landed's included: 0 after a cut. */
	readonly streak: number;
	/**
	 * What the last landing cut off, until the next box is let go: how far the box landed from the middle of the box
	 * below, which is the width of the piece that fell, off its right end (above 0) or its left end (below 0). 0: none.
	 */
	readonly cut: number;
}

/** How far the tower's sway takes a box at [height] (1: the first box) at [clock], across: no further than the third. */
export function apilaSway(s: ApilaState, height: number, clock: number): number {
	if (s.sway === 0) return 0;
	// A triangle wave from the middle: a quarter of a period in, it starts there, going right (or
	// left, for a sway below 0).
	const half = div(s.swayTicks, 2);
	const phase = (clock + div(s.swayTicks, 4)) % s.swayTicks;
	const up = phase < half ? phase : s.swayTicks - phase;
	const h = height < APILA.goal ? height : APILA.goal;
	return div((div(2 * s.sway * up, half) - s.sway) * h, APILA.goal);
}

/** Where box [k] (from 0) is at [clock] while it hangs, having started at [from]: back and forth. */
export function apilaHanging(s: ApilaState, k: number, from: number, clock: number): number {
	const width = APILA.right - APILA.left;
	const went = ((clock - from) * s.v) % (2 * width);
	const along = went <= width ? went : 2 * width - went;
	return (k + s.side) % 2 === 0 ? APILA.left + along : APILA.right - along;
}

/** Where the top of the tower is at [clock]: the last box landed's middle, or the base's. */
export function apilaTop(s: ApilaState, clock: number): number {
	const n = s.placed.length;
	return n === 0 ? APILA.base : (s.placed[n - 1] ?? 0) + apilaSway(s, n, clock);
}

/** The width of the top of the tower (the last box landed, or the base), which is the next box's. */
export function apilaWidth(s: ApilaState): number {
	const n = s.placed.length;
	return n === 0 ? s.width : (s.widths[n - 1] ?? 0);
}

/** The left end of a box [width] wide whose middle is at [mid]. */
export function apilaLeft(mid: number, width: number): number {
	return mid - div(width, 2);
}

/** The piece the last landing cut off, as it was when it landed (its middle and width), or null if none. */
export function apilaCut(s: ApilaState): { mid: number; width: number } | null {
	if (s.cut === 0) return null;
	const width = abs(s.cut);
	// The box let go was as wide as what it kept plus the piece.
	const wide = apilaWidth(s) + width;
	const left = apilaLeft(s.dropX, wide) + (s.cut > 0 ? wide - width : 0);
	return { mid: left + div(width, 2), width };
}

/** How close to the middle of the box below a box landed: 1000 right on it, 0 [room] off it, the most it may stay. */
export function apilaPrecision(off: number, room: number): number {
	return 1000 - div(off * 1000, room);
}

/** [s] as its falling box lands on the box below, which is as wide as it, at this tick. */
function landing(s: ApilaState): ApilaState {
	const below = apilaTop(s, s.clock);
	const wide = apilaWidth(s);
	const off = s.dropX - below;
	const kept = wide - abs(off);
	if (abs(off) <= s.perfect) {
		// Perfect: right on it, not cut; from the second in a row, wider, up to the first box's width.
		const streak = s.streak + 1;
		const width = streak < APILA.regrowFrom ? wide : wide + s.regrow < s.width ? wide + s.regrow : s.width;
		return landed({ ...s, streak }, below, width, 1000);
	}
	// Too little of it over the box below: it falls whole, and another one comes.
	if (kept < s.least) return { ...s, streak: 0, from: nextFrom(s), ...missOf(s, apila.tally(s)) };
	// Cut: what overhangs falls, and what is over the box below stays, from the right one of the two left ends.
	const mid = apilaLeft(off > 0 ? s.dropX : below, wide) + div(kept, 2);
	return landed({ ...s, streak: 0, cut: off }, mid, kept, apilaPrecision(abs(off), wide - s.least));
}

/** When the box after the one landing now starts hanging: after the pause. */
const nextFrom = (s: ApilaState): number => s.clock + 1 + s.pauseTicks;

/** [s] with its box landed at [mid] across the stage, [width] wide, at [precision]: the next box hangs after the pause. */
function landed(s: ApilaState, mid: number, width: number, precision: number): ApilaState {
	const k = s.placed.length;
	return {
		...s,
		placed: [...s.placed, mid - apilaSway(s, k + 1, s.clock)],
		widths: [...s.widths, width],
		from: nextFrom(s),
		score: goalScore(s.score, k, s.goal, precision),
	};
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
			missed: false,
			hurt: 0,
			clock: 0,
			v: faster(APILA.v, speed),
			fallTicks: scale(APILA.fall, speed),
			pauseTicks: scale(APILA.pause, speed),
			width: level === 1 ? APILA.width : APILA.widthNarrow,
			least: faster(level === 3 ? APILA.leastSwaying : APILA.least, speed),
			perfect: faster(APILA.perfect, speed),
			regrow: faster(APILA.regrow, speed),
			sway: level !== 3 ? 0 : toLeft ? -APILA.sway : APILA.sway,
			swayTicks: scale(APILA.swayTicks, speed),
			side,
			goal: APILA.goal,
			placed: [],
			widths: [],
			from: 0,
			dropX: 0,
			falling: 0,
			score: 0,
			streak: 0,
			cut: 0,
		};
	},

	step(s: ApilaState, input: readonly Kind[]): ApilaState {
		if (s.hurt > 0) return hurting(s);
		let t = s;
		if (s.falling === 0 && s.clock >= s.from && input.includes('down')) {
			t = { ...s, dropX: apilaHanging(s, s.placed.length, s.from, s.clock), falling: s.fallTicks, cut: 0 };
		}
		if (t.falling > 0) {
			t = { ...t, falling: t.falling - 1 };
			if (t.falling === 0) t = landing(t);
		}
		return { ...t, tick: s.tick + 1, clock: s.clock + 1 };
	},

	done: () => false, // there is always another box

	outcome: (s) => outcomeOf(apila.tally(s), s.missed, div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.placed.length }),

	fields: (s) => [
		s.tick,
		s.missed ? 1 : 0,
		s.hurt,
		s.clock,
		s.v,
		s.fallTicks,
		s.pauseTicks,
		s.width,
		s.least,
		s.perfect,
		s.regrow,
		s.sway,
		s.swayTicks,
		s.side,
		s.goal,
		s.from,
		s.dropX,
		s.falling,
		s.score,
		s.streak,
		s.cut,
		...s.placed,
		...s.widths,
	],
};
