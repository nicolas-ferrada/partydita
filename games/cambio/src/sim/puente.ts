// El puente ("¡Cruza!"): you stand at the edge of your platform, with a gap before the next one. A
// stick grows up from the edge by itself, and a tap makes it fall across the gap as a bridge. Too
// short, it falls into the gap, and so do you; left to grow longer than the next platform's far
// end, it falls by itself, and you walk off it: both a miss, and you are back at the same edge. On
// the platform, you walk across to its far edge, and the next gap comes. The goal is two crossings;
// then the gaps keep coming until the time is up, and each one crossed is a point (goal.ts). The
// stick waits a moment before it grows, and a tap then, while it falls or while you walk does
// nothing. It grows faster at higher speeds. Level 2: narrower platforms, and longer gaps. Level 3:
// narrower still, and gaps from short to long.
//
// Never under 300 ms: no platform is narrower than what the stick grows in `least` ticks at the
// speed, so the taps that land on it last 316 ms or more. At higher speeds, that widens the
// narrowest ones.
//
// Positions are in millionths of the stage, across, in a world that goes on to the right: a screen
// follows the hero. Platform 0 is the one the hero starts on, its right edge at `edge`; crossing k
// goes from platform k's right edge to platform k + 1.
import { goalScore, hurting, missOf, outcomeOf } from './goal.ts';
import { abs, div, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame, Playing } from './types.ts';

export const PUENTE = {
	/** The right edge of the platform the hero starts on, across the stage. */
	edge: 250_000,
	/** How much the stick grows each tick, at ×1.0. */
	v: 5_500,
	/** The platforms' widths, by level: the narrowest, and how many steps wider one may be. */
	widthMin: [210_000, 168_000, 140_000],
	widthSteps: [10, 9, 8],
	/** The gaps before each platform: the shortest, and how many steps longer, by level. */
	gapMin: 126_000,
	gapSteps: [17, 27, 32],
	step: 7_000,
	/** No platform is narrower than what the stick grows in this many ticks at the speed: 316 ms. */
	least: 19,
	/** The crossings the goal asks for. */
	goal: 2,
	/** The gaps there are: more than fit in the time. */
	most: 10,
	/** The ticks before the stick grows, those it takes to fall, and the hero to walk across it, at ×1.0. */
	rest: 18,
	fall: 9,
	walk: 18,
	/** Play time in ticks at ×1.0, at every level: 6 s. */
	ticks: 360,
} as const;

export interface PuenteState extends Playing {
	/** How much the stick grows each tick, and the ticks of its rest, its fall and the walk across it, at this speed. */
	readonly v: number;
	readonly restTicks: number;
	readonly fallTicks: number;
	readonly walkTicks: number;
	/** Each platform's left end and width, from the one the hero starts on. */
	readonly lefts: readonly number[];
	readonly widths: readonly number[];
	/** The crossings the goal asks for. */
	readonly goal: number;
	/** The platform the hero is on: the crossings made so far. */
	readonly n: number;
	/** The stick: growing, falling or down, until the next one. */
	readonly length: number;
	/** Ticks left before the stick grows, of its fall, and of the walk across it (all 0: growing). */
	readonly rest: number;
	readonly falling: number;
	readonly walking: number;
	/** The precision of the goal's crossings, added up. */
	readonly score: number;
}

/** The right edge of platform [k], where the hero stands to cross from it. */
export function puenteEdge(s: PuenteState, k: number): number {
	return (s.lefts[k] ?? 0) + (s.widths[k] ?? 0);
}

/**
 * Where a stick [length] long from platform [k]'s edge ends: short of platform k + 1 (below 0), on
 * it (0), or past it (above 0).
 */
export function puenteFit(s: PuenteState, k: number, length: number): number {
	const end = puenteEdge(s, k) + length;
	const left = s.lefts[k + 1] ?? 0;
	return end < left ? -1 : end > left + (s.widths[k + 1] ?? 0) ? 1 : 0;
}

/** How close to the middle of platform [k] + 1 a stick [length] long from platform k's edge ended: 1000 right there, 0 at an end. */
export function puentePrecision(s: PuenteState, k: number, length: number): number {
	const half = div(s.widths[k + 1] ?? 0, 2);
	const off = abs(puenteEdge(s, k) + length - ((s.lefts[k + 1] ?? 0) + half));
	const p = 1000 - div(off * 1000, half);
	return p < 0 ? 0 : p;
}

/** [s] with no stick, about to grow a new one. */
const stands = (s: PuenteState): PuenteState => ({ ...s, length: 0, rest: s.restTicks });

/** [s] with its stick down across gap [n]: its length decides the crossing. */
function down(s: PuenteState): PuenteState {
	if (puenteFit(s, s.n, s.length) !== 0) return { ...s, ...missOf(s, puente.tally(s)) };
	const score = goalScore(s.score, s.n, s.goal, puentePrecision(s, s.n, s.length));
	return { ...s, score, n: s.n + 1, walking: s.walkTicks };
}

export const puente: Microgame<PuenteState> = {
	id: 'puente',

	ticks: (_level, speed) => scale(PUENTE.ticks, speed),

	init(seed: number, level: Level, speed: number): PuenteState {
		const next = splitmix32(seed);
		const v = faster(PUENTE.v, speed);
		const least = PUENTE.least * v;
		const width = (): number => {
			const w = (PUENTE.widthMin[level - 1] ?? 0) + PUENTE.step * between(next, 0, PUENTE.widthSteps[level - 1] ?? 0);
			return w < least ? least : w;
		};
		const first = width();
		const lefts: number[] = [PUENTE.edge - first];
		const widths: number[] = [first];
		for (let k = 0; k < PUENTE.most; k++) {
			const gap = PUENTE.gapMin + PUENTE.step * between(next, 0, PUENTE.gapSteps[level - 1] ?? 0);
			lefts.push((lefts[k] ?? 0) + (widths[k] ?? 0) + gap);
			widths.push(width());
		}
		const restTicks = scale(PUENTE.rest, speed);
		return {
			tick: 0,
			missed: false,
			hurt: 0,
			v,
			restTicks,
			fallTicks: scale(PUENTE.fall, speed),
			walkTicks: scale(PUENTE.walk, speed),
			lefts,
			widths,
			goal: PUENTE.goal,
			n: 0,
			length: 0,
			rest: restTicks,
			falling: 0,
			walking: 0,
			score: 0,
		};
	},

	step(s: PuenteState, input: readonly Kind[]): PuenteState {
		if (puente.done(s)) return s;
		if (s.hurt > 0) return hurting(s, stands);
		const now = { ...s, tick: s.tick + 1 };
		if (s.falling > 0) {
			const falling = s.falling - 1;
			return falling > 0 ? { ...now, falling } : down({ ...now, falling });
		}
		if (s.walking > 0) {
			const walking = s.walking - 1;
			return walking > 0 ? { ...now, walking } : stands({ ...now, walking });
		}
		if (s.rest > 0) return { ...now, rest: s.rest - 1 };
		if (input.includes('down')) return { ...now, falling: s.fallTicks };
		const length = s.length + s.v;
		// Longer than any that lands: it falls by itself.
		return { ...now, length, falling: puenteFit(s, s.n, length) > 0 ? s.fallTicks : 0 };
	},

	done: (s) => s.n >= s.lefts.length - 1,

	outcome: (s) => outcomeOf(puente.tally(s), s.missed, div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.n }),

	fields: (s) => [
		s.tick,
		s.missed ? 1 : 0,
		s.hurt,
		s.v,
		s.restTicks,
		s.fallTicks,
		s.walkTicks,
		s.goal,
		s.n,
		s.length,
		s.rest,
		s.falling,
		s.walking,
		s.score,
		...s.lefts,
		...s.widths,
	],
};
