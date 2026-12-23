// El salto cargado ("¡Brinca!"): you stand on a platform, with the next one across a gap. A jump
// charges by itself, longer and longer, and a tap makes it. Land on the next platform and you stay
// right where you landed, so the next jump starts from there; land close to its middle and it is
// perfect, and perfects in a row are a streak. Short of it, into the gap, is a miss, and so is
// letting the charge go past the platform, which jumps by itself: you are back where you jumped
// from. A charge too weak to leave your own platform is a hop in place: nothing is lost, and the
// charge starts over, so mashing never works. The goal is two jumps; then the platforms keep coming
// until the time is up, and each one reached is a point (goal.ts). The charge waits a moment before
// it starts, and a tap then or in the air does nothing. It grows faster at higher speeds. Level 2:
// narrower platforms, farther apart. Level 3: narrower still, from near to far.
//
// Never under 300 ms: no platform is narrower than how far `least` ticks of charge take you at the
// speed, so the taps that land on it last 316 ms or more. At higher speeds, that widens the
// narrowest ones.
//
// Positions are in millionths of the stage, across, in a world that goes on to the right: a screen
// follows the jumper. Platform 0 is the one you start on, in the middle of it, at `start`.
import { goalScore, hurting, missOf, outcomeOf } from './goal.ts';
import { abs, div, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame, Playing } from './types.ts';

export const SALTO = {
	/** The middle of the platform you start on, across the stage. */
	start: 250_000,
	/** How far a jump goes for each tick charged, at ×1.0. */
	r: 5_000,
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
	goal: 2,
	/** The platforms there are after the first: more than fit in the time. */
	most: 10,
	/** The ticks before a jump charges, and those it is in the air, at ×1.0. */
	rest: 18,
	air: 18,
	/** Play time in ticks at ×1.0, at every level: 6 s. */
	ticks: 360,
} as const;

export interface SaltoState extends Playing {
	/** How far a jump goes for each tick charged, and the ticks of its rest and in the air, at this speed. */
	readonly r: number;
	readonly restTicks: number;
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
	/** Where you stand, across; in the air or fallen, where you jumped from. */
	readonly x: number;
	/** The ticks charged: the squash; in the air or fallen, the jump's. */
	readonly charge: number;
	/** Ticks left before the jump charges, and in the air (both 0: charging), and where the last jump lands or landed: `x` for a hop in place. */
	readonly rest: number;
	readonly air: number;
	readonly to: number;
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

/** [s] standing at `x`, about to charge a new jump. */
const stands = (s: SaltoState): SaltoState => ({ ...s, charge: 0, rest: s.restTicks, to: s.x });

/** [s] with its jump charged [charge] ticks and in the air. */
const jumps = (s: SaltoState, charge: number): SaltoState => ({
	...s,
	charge,
	air: s.airTicks,
	to: saltoLanding(s, s.n, s.x, charge),
});

/** [s] as its jump comes down at `to`. */
function lands(s: SaltoState): SaltoState {
	if (s.to === s.x) return stands(s); // a hop in place
	if (saltoFit(s, s.n, s.to) !== 0) return { ...s, streak: 0, ...missOf(s, salto.tally(s)) };
	const n = s.n + 1;
	const off = abs(s.to - saltoMid(s, n));
	const score = goalScore(s.score, s.n, s.goal, saltoPrecision(s, n, off));
	return stands({ ...s, n, x: s.to, score, streak: off <= s.perfect ? s.streak + 1 : 0 });
}

export const salto: Microgame<SaltoState> = {
	id: 'salto',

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
		const restTicks = scale(SALTO.rest, speed);
		return {
			tick: 0,
			missed: false,
			hurt: 0,
			r,
			restTicks,
			airTicks: scale(SALTO.air, speed),
			perfect: SALTO.perfect * r,
			lefts,
			widths,
			goal: SALTO.goal,
			n: 0,
			x,
			charge: 0,
			rest: restTicks,
			air: 0,
			to: x,
			score: 0,
			streak: 0,
		};
	},

	step(s: SaltoState, input: readonly Kind[]): SaltoState {
		if (salto.done(s)) return s;
		if (s.hurt > 0) return hurting(s, stands);
		const now = { ...s, tick: s.tick + 1 };
		if (s.air > 0) {
			const air = s.air - 1;
			return air > 0 ? { ...now, air } : lands({ ...now, air });
		}
		if (s.rest > 0) return { ...now, rest: s.rest - 1 };
		if (input.includes('down')) return jumps(now, s.charge);
		const charge = s.charge + 1;
		// Farther than any that lands: it jumps by itself.
		return saltoFit(s, s.n, s.x + charge * s.r) > 0 ? jumps(now, charge) : { ...now, charge };
	},

	done: (s) => s.n >= s.lefts.length - 1,

	outcome: (s) => outcomeOf(salto.tally(s), s.missed, div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.n }),

	fields: (s) => [
		s.tick,
		s.missed ? 1 : 0,
		s.hurt,
		s.r,
		s.restTicks,
		s.airTicks,
		s.perfect,
		s.goal,
		s.n,
		s.x,
		s.charge,
		s.rest,
		s.air,
		s.to,
		s.score,
		s.streak,
		...s.lefts,
		...s.widths,
	],
};
