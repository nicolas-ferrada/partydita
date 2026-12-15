// El puente ("¡Cruza!"): you stand at the edge of your platform, with a gap before the next one.
// Hold, and a stick grows up from the edge; let go, and it falls across the gap as a bridge. Too
// short, it falls into the gap, and so do you; too long, past the next platform, and you walk off
// its far end. On it, you walk across to that platform's far edge, and the next gap comes. It is
// judged on the stick's length as you let go, which is how long you held: a matter of judging the
// gap, not of a reflex, so the latency of a phone changes nothing. The goal is one crossing; then the
// gaps keep coming until the time is up, and each one crossed is a point (goal.ts). Each stick is
// one hold, and a tap is a stick shorter than any gap: mashing never works. While the stick falls and
// you walk, the button does nothing. The stick grows faster at higher speeds. Level 2: narrower
// platforms, and longer gaps. Level 3: narrower still, and gaps from short to long.
//
// Never under 300 ms: no platform is narrower than what the stick grows in `least` ticks at the
// speed, so the hold lengths that land on it last 316 ms or more. At higher speeds, that widens the
// narrowest ones. And no gap is shorter than what the stick grows in 9 ticks at ×2.0 (150 ms): a tap
// never reaches.
//
// Positions are in millionths of the stage, across, in a world that goes on to the right: a screen
// follows the hero. Platform 0 is the one the hero starts on, its right edge at `edge`; crossing k
// goes from platform k's right edge to platform k + 1.
import { goalScore, outcomeOf } from './goal.ts';
import { abs, div, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const PUENTE = {
	/** The right edge of the platform the hero starts on, across the stage. */
	edge: 250_000,
	/** How much the stick grows each tick held, at ×1.0. */
	v: 7_000,
	/** The platforms' widths, by level: the narrowest, and how many steps wider one may be. */
	widthMin: [210_000, 168_000, 140_000],
	widthSteps: [10, 9, 8],
	/** The gaps before each platform: the shortest (18 ticks of the stick at ×1.0, 9 at ×2.0), and how many steps longer, by level. */
	gapMin: 126_000,
	gapSteps: [17, 27, 32],
	step: 7_000,
	/** No platform is narrower than what the stick grows in this many ticks at the speed: 316 ms. */
	least: 19,
	/** The crossings the goal asks for. */
	goal: 1,
	/** The gaps there are: more than fit in the time. */
	most: 10,
	/** The ticks the stick takes to fall, and the hero to walk across it, at ×1.0. */
	fall: 9,
	walk: 15,
	/** Play time in ticks at ×1.0, at every level: 4 s. */
	ticks: 240,
} as const;

/** Still being played; every gap there was crossed; the stick fell short, into the gap; it went past the next platform. */
export const PUENTE_PLAYING: number = 0;
export const PUENTE_CLEARED: number = 1;
export const PUENTE_SHORT: number = 2;
export const PUENTE_LONG: number = 3;

export interface PuenteState {
	readonly tick: number;
	/** How much the stick grows each tick held, and the ticks it takes to fall and to walk across, at this speed. */
	readonly v: number;
	readonly fallTicks: number;
	readonly walkTicks: number;
	/** Each platform's left end and width, from the one the hero starts on. */
	readonly lefts: readonly number[];
	readonly widths: readonly number[];
	/** The crossings the goal asks for. */
	readonly goal: number;
	/** The platform the hero is on: the crossings made so far. */
	readonly n: number;
	readonly held: boolean;
	/** The stick: growing while held; once let go, the one that falls or fell, until the next hold. */
	readonly length: number;
	/** Ticks left of the stick's fall, and of the walk across it (0: not falling, not walking). */
	readonly falling: number;
	readonly walking: number;
	readonly status: number;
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

export const puente: Microgame<PuenteState> = {
	id: 'puente',
	control: 'hold',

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
		return {
			tick: 0,
			v,
			fallTicks: scale(PUENTE.fall, speed),
			walkTicks: scale(PUENTE.walk, speed),
			lefts,
			widths,
			goal: PUENTE.goal,
			n: 0,
			held: false,
			length: 0,
			falling: 0,
			walking: 0,
			status: PUENTE_PLAYING,
			score: 0,
		};
	},

	step(s: PuenteState, input: readonly Kind[]): PuenteState {
		if (s.status !== PUENTE_PLAYING) return s;
		let { n, held, length, falling, walking, status, score } = s;
		for (const kind of input) {
			if (falling > 0 || walking > 0) break; // the stick falls, or the hero walks: nothing to do
			if (kind === 'down' && !held) {
				held = true;
				length = 0;
			} else if (kind === 'up' && held) {
				held = false;
				falling = s.fallTicks;
			}
		}
		if (held) {
			length += s.v;
		} else if (falling > 0) {
			falling -= 1;
			if (falling === 0) {
				// The stick is down: its length decides the crossing.
				const fit = puenteFit(s, n, length);
				if (fit < 0) status = PUENTE_SHORT;
				else if (fit > 0) status = PUENTE_LONG;
				else {
					score = goalScore(score, n, s.goal, puentePrecision(s, n, length));
					n += 1;
					if (n >= s.lefts.length - 1) status = PUENTE_CLEARED;
					else walking = s.walkTicks;
				}
			}
		} else if (walking > 0) {
			walking -= 1;
		}
		return { ...s, tick: s.tick + 1, n, held, length, falling, walking, status, score };
	},

	done: (s) => s.status !== PUENTE_PLAYING,

	outcome: (s) => outcomeOf(puente.tally(s), div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.n }),

	fields: (s) => [
		s.tick,
		s.v,
		s.fallTicks,
		s.walkTicks,
		s.goal,
		s.n,
		s.held ? 1 : 0,
		s.length,
		s.falling,
		s.walking,
		s.status,
		s.score,
		...s.lefts,
		...s.widths,
	],
};
