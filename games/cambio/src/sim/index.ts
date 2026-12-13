// ¡Cambio!'s simulation: the microgames, their schedule in a block and the check of a result.
//
// Each phone plays its own board with this code, from the block's seed, and sends what the player
// did (a log of inputs by tick); the server replays the log with the same code to decide whether
// the microgame was passed. So the two must agree to the last integer:
//   - every number a state holds is an integer; the only division is `div` (rounded down);
//   - no trigonometric, exponential, power or root function, nor any float literal: JavaScript
//     engines may differ in their last digits;
//   - randomness is SplitMix32 from the seed (rng.ts), never the engine's own;
//   - nothing in this folder imports anything from outside it.
// The test vectors (vectors.json) say what each log gives: any copy of this folder must give the
// same. A change to any rule here is a new SIM_VERSION, and new vectors. A new microgame changes no
// other's rules, so it keeps the version: a copy without it can't play that one, and says so.
import { apila, type ApilaState } from './apila.ts';
import { carril, type CarrilState } from './carril.ts';
import { cuerda, type CuerdaState } from './cuerda.ts';
import { estaciona, type EstacionaState } from './estaciona.ts';
import { infla, type InflaState } from './infla.ts';
import { div, scale } from './math.ts';
import {
	KINDS,
	type Entry,
	type Kind,
	type Level,
	type Log,
	type Microgame,
	type MicrogameId,
} from './types.ts';

export * from './types.ts';
export { seedOf, splitmix32 } from './rng.ts';
export { div, scale } from './math.ts';
export * from './infla.ts';
export * from './estaciona.ts';
export * from './cuerda.ts';
export * from './carril.ts';
export * from './apila.ts';

/** The rules' version: a change to any of them bumps it, and the vectors are made again (not a new microgame). */
export const SIM_VERSION = 1;

export const TICKS_PER_SECOND = 60;

/** The most inputs one microgame's log may have. */
export const MAX_EVENTS = 64;

/** Before each microgame, its order ("¡Infla!"), and after it, its payoff: ticks at ×1.0. */
export const ORDER_TICKS = 48;
export const PAYOFF_TICKS = 36;

export interface States {
	infla: InflaState;
	estaciona: EstacionaState;
	cuerda: CuerdaState;
	carril: CarrilState;
	apila: ApilaState;
}

export const MICROGAME: { readonly [K in MicrogameId]: Microgame<States[K]> } = {
	infla,
	estaciona,
	cuerda,
	carril,
	apila,
};

/** [ticks] as whole milliseconds, rounded down. */
export function msOf(ticks: number): number {
	return div(ticks * 1000, TICKS_PER_SECOND);
}

/** The tick [ms] milliseconds after a start, rounded down. */
export function tickOf(ms: number): number {
	return div(ms * TICKS_PER_SECOND, 1000);
}

/**
 * A microgame's place in its block, in ticks from the block's start: its order starts at `at`, its
 * play at `play` and lasts `ticks`, and its payoff ends at `end`, where the next one starts.
 */
export interface Slot {
	readonly id: MicrogameId;
	readonly at: number;
	readonly play: number;
	readonly ticks: number;
	readonly end: number;
}

/** The block's microgames, one after the other, at [level] and [speed]. */
export function schedule(list: readonly MicrogameId[], level: Level, speed: number): Slot[] {
	const slots: Slot[] = [];
	let at = 0;
	for (const id of list) {
		const play = at + scale(ORDER_TICKS, speed);
		const ticks = MICROGAME[id].ticks(level, speed);
		const end = play + ticks + scale(PAYOFF_TICKS, speed);
		slots.push({ id, at, play, ticks, end });
		at = end;
	}
	return slots;
}

/**
 * [raw] as a log for a microgame of [ticks] ticks, or null when it is not one: at most MAX_EVENTS
 * inputs, each a whole tick from 0 to ticks - 1 and a known kind, in order of tick.
 */
export function parseLog(raw: unknown, ticks: number): Log | null {
	if (!Array.isArray(raw) || raw.length > MAX_EVENTS) return null;
	const log: Entry[] = [];
	let last = 0;
	for (const item of raw as unknown[]) {
		if (!Array.isArray(item) || item.length !== 2) return null;
		const tick: unknown = item[0];
		const kind: unknown = item[1];
		if (typeof tick !== 'number' || !Number.isInteger(tick) || tick < last || tick >= ticks) {
			return null;
		}
		if (!(KINDS as readonly unknown[]).includes(kind)) return null;
		log.push([tick, kind as Kind]);
		last = tick;
	}
	return log;
}

/** The state a microgame ends in, played from [seed] with [log] (a valid one). */
export function simulate<S>(
	game: Microgame<S>,
	seed: number,
	level: Level,
	speed: number,
	log: Log,
): S {
	let state = game.init(seed, level, speed);
	const ticks = game.ticks(level, speed);
	let next = 0;
	for (let t = 0; t < ticks && !game.done(state); t++) {
		const input: Kind[] = [];
		for (let e = log[next]; e !== undefined && e[0] === t; e = log[++next]) input.push(e[1]);
		state = game.step(state, input);
	}
	return state;
}

/** 32-bit FNV-1a over [fields], four bytes each. */
export function hashOf(fields: readonly number[]): number {
	let h = 0x811c9dc5;
	for (const v of fields) {
		for (let k = 0; k < 4; k++) {
			h ^= (v >>> (k * 8)) & 0xff;
			h = Math.imul(h, 0x01000193);
		}
	}
	return h >>> 0;
}

/** What a log gives: passed or not, the precision (0 to 1000) and the hash of the final state. */
export interface Result {
	readonly passed: boolean;
	readonly precision: number;
	readonly hash: number;
}

function resultOf<S>(game: Microgame<S>, seed: number, level: Level, speed: number, log: Log) {
	const state = simulate(game, seed, level, speed, log);
	const { passed, precision } = game.outcome(state);
	return { passed, precision, hash: hashOf(game.fields(state)) };
}

/** Microgame [id] played from [seed] at [level] and [speed] with [log] (a valid one). */
export function run(id: MicrogameId, seed: number, level: Level, speed: number, log: Log): Result {
	switch (id) {
		case 'infla':
			return resultOf(infla, seed, level, speed, log);
		case 'estaciona':
			return resultOf(estaciona, seed, level, speed, log);
		case 'cuerda':
			return resultOf(cuerda, seed, level, speed, log);
		case 'carril':
			return resultOf(carril, seed, level, speed, log);
		case 'apila':
			return resultOf(apila, seed, level, speed, log);
	}
}
