// Clavar en el tronco ("¡Clava!"): a log turns, slowly, and a tap throws a knife at it from below.
// The knife sticks where it hits and stays there, turning with the log; a knife that hits one
// already stuck bounces off, and that is the miss: the danger is what you stuck there yourself. The
// log comes with some knives already in it. After each throw the next knife takes a moment to come
// to hand, and a tap before it is there starts that wait over: mashing never throws a knife at all.
// The goal is two knives; then the knives left keep coming until the time is up, and each one that
// sticks is a point (goal.ts). The log turns faster at higher speeds, up to ×1.5. Level 2: two knives
// already in it, and a quicker log. Level 3: quicker still, and each knife that sticks turns the log
// the other way.
//
// Never under 300 ms: a knife sticks only `clear` or more from every other one, and the log holds
// no more knives than leave a free stretch `least` ticks of its turn long or more, wherever they
// were stuck. The more evenly they sit, the less room there is between them, and that is the worst
// case: so at higher speeds fewer knives fit. A free stretch the end of the time cuts is shorter.
//
// Angles are in millionths of a turn, on the log: the log has turned `rot`, so the angle under the
// throw is TURN - rot (`troncoUnder`). A knife thrown flies for `flyTicks` and sticks, or bounces,
// at the angle that is under the throw as it arrives.
import { goalScore, outcomeOf } from './goal.ts';
import { abs, div, faster, scale } from './math.ts';
import { between, splitmix32 } from './rng.ts';
import type { Kind, Level, Microgame } from './types.ts';

export const TRONCO = {
	/** A whole turn of the log. */
	turn: 1_000_000,
	/** How long the log takes to turn once at ×1.0, by level: 4 s, 3.3 s and 2.7 s. */
	turnTicks: [240, 200, 160],
	/** The log turns faster up to this speed (×1.5), and no faster past it, so it holds enough knives. */
	turnsUpTo: 15,
	/** How close to another knife a knife may stick: closer, it hits it and bounces. */
	clear: 30_000,
	/** The knives already in the log at the start, by level. */
	obstacles: [1, 2, 2],
	/** No free stretch the knives leave on the log is shorter than this many ticks of its turn: 316 ms. */
	least: 19,
	/** The most knives a log holds, those it came with included. */
	most: 8,
	/** A throw's ticks in the air at ×1.0, and the wait for the next knife after it sticks (never under `waitMin`, 300 ms). */
	fly: 6,
	wait: 20,
	waitMin: 18,
	/** The knives the goal asks for. */
	goal: 2,
	/** Play time in ticks at ×1.0, at every level: 5 s. */
	ticks: 300,
} as const;

/** Still being played; every knife there was stuck; one hit a knife already stuck and bounced off. */
export const TRONCO_PLAYING: number = 0;
export const TRONCO_CLEARED: number = 1;
export const TRONCO_HIT: number = 2;

export interface TroncoState {
	readonly tick: number;
	/** How far the log turns each tick at this speed, and which way (1 or -1). */
	readonly w: number;
	readonly dir: number;
	/** How far the log has turned, from 0 to TURN - 1. */
	readonly rot: number;
	/** 1 when each knife that sticks turns the log the other way (level 3). */
	readonly flip: number;
	/** A throw's ticks in the air, and the wait for the next knife, at this speed. */
	readonly flyTicks: number;
	readonly waitTicks: number;
	/** The knives the log came with: the first ones in `stuck`. */
	readonly obstacles: number;
	/** The knives there are to throw: as many as the log holds at this speed, less those it came with. */
	readonly knives: number;
	/** The knives the goal asks for. */
	readonly goal: number;
	/** Every knife in the log, by its angle on the log: those it came with, then those thrown, in order. */
	readonly stuck: readonly number[];
	/** The knives thrown that stuck. */
	readonly n: number;
	/** Ticks left of the knife in the air (0: none), and of the wait for the next one (0: in hand, ready). */
	readonly flying: number;
	readonly wait: number;
	/** Where on the log the last knife thrown arrived, stuck or bounced (-1: none yet). */
	readonly last: number;
	readonly status: number;
	/** The precision of the goal's knives, added up. */
	readonly score: number;
}

/** The angle on the log that is under the throw when the log has turned [rot]. */
export function troncoUnder(rot: number): number {
	return (TRONCO.turn - rot) % TRONCO.turn;
}

/** How far apart two angles on the log are, the short way round. */
export function troncoApart(a: number, b: number): number {
	const d = abs(a - b);
	return d <= TRONCO.turn - d ? d : TRONCO.turn - d;
}

/** A knife arriving at angle [at] hits one already stuck in [stuck]. */
export function troncoHits(stuck: readonly number[], at: number): boolean {
	return stuck.some((a) => troncoApart(a, at) < TRONCO.clear);
}

/**
 * How close to the middle of its free stretch a knife stuck at [at] is, between the knives on either side of it in
 * [stuck]: 1000 right in the middle, 0 at `clear` from one of them.
 */
export function troncoPrecision(stuck: readonly number[], at: number): number {
	const turn: number = TRONCO.turn;
	let ahead = turn;
	let behind = turn;
	for (const a of stuck) {
		const up = (a - at + turn) % turn;
		const down = (at - a + turn) % turn;
		if (up > 0 && up < ahead) ahead = up;
		if (down > 0 && down < behind) behind = down;
	}
	const room = ahead + behind - 2 * TRONCO.clear;
	return room > 0 ? 1000 - div(abs(ahead - behind) * 1000, room) : 1000;
}

/** How many knives a log turning [w] a tick holds: every free stretch they leave is `least` ticks of its turn or more. */
export function troncoRoom(w: number): number {
	const room = div(TRONCO.turn, TRONCO.least * w + 2 * TRONCO.clear) + 1;
	return room < TRONCO.most ? room : TRONCO.most;
}

export const tronco: Microgame<TroncoState> = {
	id: 'tronco',
	control: 'tap',

	ticks: (_level, speed) => scale(TRONCO.ticks, speed),

	init(seed: number, level: Level, speed: number): TroncoState {
		const next = splitmix32(seed);
		const w = faster(div(TRONCO.turn, TRONCO.turnTicks[level - 1] ?? 240), speed < TRONCO.turnsUpTo ? speed : TRONCO.turnsUpTo);
		const dir = between(next, 0, 1) === 1 ? 1 : -1;
		const obstacles = TRONCO.obstacles[level - 1] ?? 1;
		// The second knife across the log from the first, give or take: never too close to it.
		const first = between(next, 0, TRONCO.turn - 1);
		const stuck = obstacles === 1 ? [first] : [first, (first + between(next, 350_000, 650_000)) % TRONCO.turn];
		const scaledWait = scale(TRONCO.wait, speed);
		const waitTicks = scaledWait < TRONCO.waitMin ? TRONCO.waitMin : scaledWait;
		return {
			tick: 0,
			w,
			dir,
			rot: between(next, 0, TRONCO.turn - 1),
			flip: level === 3 ? 1 : 0,
			flyTicks: scale(TRONCO.fly, speed),
			waitTicks,
			obstacles,
			knives: troncoRoom(w) - obstacles,
			goal: TRONCO.goal,
			stuck,
			n: 0,
			flying: 0,
			// The first knife comes to hand like every other one.
			wait: waitTicks,
			last: -1,
			status: TRONCO_PLAYING,
			score: 0,
		};
	},

	step(s: TroncoState, input: readonly Kind[]): TroncoState {
		if (s.status !== TRONCO_PLAYING) return s;
		let { dir, flying, wait, stuck, n, last, status, score } = s;
		for (const kind of input) {
			if (kind !== 'down' || flying > 0) continue; // a knife in the air: nothing to do
			if (wait === 0) flying = s.flyTicks;
			else wait = s.waitTicks; // not in hand yet: its wait starts over
		}
		const rot = (s.rot + dir * s.w + TRONCO.turn) % TRONCO.turn;
		if (flying > 0) {
			flying -= 1;
			if (flying === 0) {
				// It arrives: on another knife it bounces off; anywhere else it sticks.
				const at = troncoUnder(rot);
				last = at;
				if (troncoHits(stuck, at)) {
					status = TRONCO_HIT;
				} else {
					score = goalScore(score, n, s.goal, troncoPrecision(stuck, at));
					stuck = [...stuck, at];
					n += 1;
					if (n >= s.knives) status = TRONCO_CLEARED;
					else {
						wait = s.waitTicks;
						if (s.flip === 1) dir = -dir;
					}
				}
			}
		} else if (wait > 0) {
			wait -= 1;
		}
		return { ...s, tick: s.tick + 1, dir, rot, flying, wait, stuck, n, last, status, score };
	},

	done: (s) => s.status !== TRONCO_PLAYING,

	outcome: (s) => outcomeOf(tronco.tally(s), div(s.score, s.goal)),

	tally: (s) => ({ goal: s.goal, cleared: s.n }),

	fields: (s) => [
		s.tick,
		s.w,
		s.dir,
		s.rot,
		s.flip,
		s.flyTicks,
		s.waitTicks,
		s.obstacles,
		s.knives,
		s.goal,
		s.n,
		s.flying,
		s.wait,
		s.last,
		s.status,
		s.score,
		...s.stuck,
	],
};
