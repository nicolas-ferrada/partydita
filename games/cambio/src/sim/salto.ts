// El salto cargado ("¡Brinca!"): you stand on a platform, with the next one across a gap. Hold, and
// you squash down, charging; let go, and you jump: the longer the charge, the farther. Land on the
// next platform and you stay right where you landed, so the next jump starts from there; land close
// to its middle and it is perfect, and perfects in a row are a streak. Short of it, into the gap, or
// past it, you fall. A charge too weak to leave your own platform is a hop in place: nothing happens.
// It is judged on how long you held, not on a reflex, so the latency of a phone changes nothing. The
// goal is one jump; then the platforms keep coming until the time is up, and each one reached is a
// point (goal.ts). Each jump is one hold, and a tap is a hop in place: mashing never works. While you
// are in the air, the button does nothing. The charge grows faster at higher speeds. Level 2: narrower
// platforms, farther apart. Level 3: narrower still, from near to far.
//
// Never under 300 ms: no platform is narrower than how far `least` ticks of charge take you at the
// speed, so the charges that land on it last 316 ms or more. At higher speeds, that widens the
// narrowest ones.
//
// Positions are in millionths of the stage, across, in a world that goes on to the right: a screen
// follows the jumper. Platform 0 is the one you start on, in the middle of it, at `start`.
import { goalScore, outcomeOf } from './goal.ts';
import { abs, div, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const SALTO = {
	/** The middle of the platform you start on, across the stage. */
	start: 250_000,
	/** How far a jump goes for each tick charged, at ×1.0. */
	r: 6_000,
	/** The platforms' widths, by level: the narrowest, and how many steps wider one may be. */
	widthMin: [180_000, 138_000, 120_000],
	widthSteps: [10, 10, 8],
	/** The gaps between platforms, by level: the shortest, and how many steps longer one may be. */
	gapMin: [60_000, 60_000, 48_000],
	gapSteps: [15, 20, 27],
	step: 6_000,
	/** No platform is narrower than how far this many ticks of charge take you at the speed: 316 ms. */
	least: 19,
	/** How far from a platform's middle a landing is perfect: this many ticks of charge (50 ms). */
	perfect: 3,
	/** The jumps the goal asks for. */
	goal: 1,
	/** The platforms there are after the first: more than fit in the time. */
	most: 10,
	/** The ticks a jump is in the air at ×1.0. */
	air: 18,
	/** Play time in ticks at ×1.0, at every level: 4 s. */
	ticks: 240,
} as const;

/** Still being played; every platform there was reached; fell, short of the next platform or past it. */
export const SALTO_PLAYING: number = 0;
export const SALTO_CLEARED: number = 1;
export const SALTO_FELL: number = 2;

export interface SaltoState {
	readonly tick: number;
	/** How far a jump goes for each tick charged, and the ticks it is in the air, at this speed. */
	readonly r: number;
	readonly airTicks: number;
	/** How far from a platform's middle a landing is perfect, at this speed. */
	readonly perfect: number;
	/** Each platform's left end and width, from the one you start on. */
	readonly lefts: readonly number[];
	readonly widths: readonly number[];
	/** The jumps the goal asks for. */
	readonly goal: number;
	/** The platform you are on: the jumps made so far. */
	readonly n: number;
	/** Where you stand, across; in the air, where you jumped from. */
	readonly x: number;
	readonly held: boolean;
	/** The ticks charged: while held, the squash; once let go, the last jump's, until the next hold. */
	readonly charge: number;
	/** Ticks left in the air (0: on the ground), and where the last jump lands or landed: `x` for a hop in place. */
	readonly air: number;
	readonly to: number;
	readonly status: number;
	/** The precision of the goal's jumps, added up. */
	readonly score: number;
	/** The perfect landings in a row, the last one's included: 0 after one that is not. */
	readonly streak: number;
}

/** The middle of platform [k]. */
export function saltoMid(s: SaltoState, k: number): number {
	return (s.lefts[k] ?? 0) + div(s.widths[k] ?? 0, 2);
}

/**
 * Where a jump charged [charge] ticks from [x], on platform [k], lands: still on platform k, a hop
 * in place (at [x]), or farther on.
 */
export function saltoLanding(s: SaltoState, k: number, x: number, charge: number): number {
	const to = x + charge * s.r;
	return to <= (s.lefts[k] ?? 0) + (s.widths[k] ?? 0) ? x : to;
}

/** A landing at [to], from platform [k]: on platform k + 1 (0), short of it (below 0), or past it (above 0). */
export function saltoFit(s: SaltoState, k: number, to: number): number {
	const left = s.lefts[k + 1] ?? 0;
	return to < left ? -1 : to > left + (s.widths[k + 1] ?? 0) ? 1 : 0;
}

/** How close to the middle of its platform a landing [off] from it was: 1000 a perfect one, 0 at an end. */
export function saltoPrecision(s: SaltoState, k: number, off: number): number {
	if (off <= s.perfect) return 1000;
	const p = 1000 - div(off * 1000, div(s.widths[k] ?? 0, 2));
	return p < 0 ? 0 : p;
}

export const salto: Microgame<SaltoState> = {
	id: 'salto',
	control: 'hold',

	ticks: (_level, speed) => scale(SALTO.ticks, speed),

	init(seed: number, level: Level, speed: number): SaltoState {
		const next = splitmix32(seed);
		const r = faster(SALTO.r, speed);
		const least = SALTO.least * r;
		const width = (): number => {
			const w = (SALTO.widthMin[level - 1] ?? 0) + SALTO.step * between(next, 0, SALTO.widthSteps[level - 1] ?? 0);
			return w < least ? least : w;
		};
		const first = width();
		const lefts: number[] = [SALTO.start - div(first, 2)];
		const widths: number[] = [first];
		for (let k = 0; k < SALTO.most; k++) {
			const gap = (SALTO.gapMin[level - 1] ?? 0) + SALTO.step * between(next, 0, SALTO.gapSteps[level - 1] ?? 0);
			lefts.push((lefts[k] ?? 0) + (widths[k] ?? 0) + gap);
			widths.push(width());
		}
		const x = (lefts[0] ?? 0) + div(first, 2);
		return {
			tick: 0,
			r,
			airTicks: scale(SALTO.air, speed),
			perfect: SALTO.perfect * r,
			lefts,
			widths,
			goal: SALTO.goal,
			n: 0,
			x,
			held: false,
			charge: 0,
			air: 0,
			to: x,
			status: SALTO_PLAYING,
			score: 0,
			streak: 0,
		};
	},

	step(s: SaltoState, input: readonly Kind[]): SaltoState {
		if (s.status !== SALTO_PLAYING) return s;
		let { n, x, held, charge, air, to, status, score, streak } = s;
		for (const kind of input) {
			if (air > 0) break; // in the air: nothing to do
			if (kind === 'down' && !held) {
				held = true;
				charge = 0;
			} else if (kind === 'up' && held) {
				held = false;
				air = s.airTicks;
				to = saltoLanding(s, n, x, charge);
			}
		}
		if (held) {
			charge += 1;
		} else if (air > 0) {
			air -= 1;
			if (air === 0 && to !== x) {
				// Landed: on the next platform it stays where it landed; anywhere else, it falls.
				if (saltoFit(s, n, to) === 0) {
					const off = abs(to - saltoMid(s, n + 1));
					streak = off <= s.perfect ? streak + 1 : 0;
					score = goalScore(score, n, s.goal, saltoPrecision(s, n + 1, off));
					n += 1;
					if (n >= s.lefts.length - 1) status = SALTO_CLEARED;
				} else {
					status = SALTO_FELL;
				}
				x = to;
			}
		}
		return { ...s, tick: s.tick + 1, n, x, held, charge, air, to, status, score, streak };
	},

	done: (s) => s.status !== SALTO_PLAYING,

	outcome: (s) => outcomeOf(salto.tally(s), div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.n }),

	fields: (s) => [
		s.tick,
		s.r,
		s.airTicks,
		s.perfect,
		s.goal,
		s.n,
		s.x,
		s.held ? 1 : 0,
		s.charge,
		s.air,
		s.to,
		s.status,
		s.score,
		s.streak,
		...s.lefts,
		...s.widths,
	],
};
