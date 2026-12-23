// ¡Cambio!'s simulation: the microgames, their schedule in a block and the check of a result.
//
// Each phone plays its own board with this code, from the block's seed, and sends what the player
// did (a log of inputs by tick); the server replays the log with the same code to decide whether
// the microgame was passed, and its points. So the two must agree to the last integer:
//   - every number a state holds is an integer; the only division is `div` (rounded down);
//   - no trigonometric, exponential, power or root function, nor any float literal: JavaScript
//     engines may differ in their last digits;
//   - randomness is SplitMix32 from the seed (rng.ts), never the engine's own;
//   - nothing in this folder imports anything from outside it.
// The test vectors (vectors.json) say what each log gives: any copy of this folder must give the
// same. A change to any rule here is a new SIM_VERSION, and new vectors; so is a new microgame, so
// that a copy without it says so before a game starts, not in the middle of one. Every microgame is
// played with taps alone, as goal.ts says: a goal that passes it, then points until its time is up,
// and a miss that never ends it.
import { apila, type ApilaState } from './apila.ts';
import { carril, type CarrilState } from './carril.ts';
import { cuerda, type CuerdaState } from './cuerda.ts';
import { infla, type InflaState } from './infla.ts';
import { div, scale } from './math.ts';
import { puente, type PuenteState } from './puente.ts';
import { salto, type SaltoState } from './salto.ts';
import { tronco, type TroncoState } from './tronco.ts';
import {
	KINDS,
	type Entry,
	type Kind,
	type Level,
	type Log,
	type Microgame,
	type MicrogameId,
	type Playing,
} from './types.ts';

export * from './types.ts';
export * from './goal.ts';
export { seedOf, splitmix32 } from './rng.ts';
export { div, scale } from './math.ts';
export * from './infla.ts';
export * from './cuerda.ts';
export * from './carril.ts';
export * from './apila.ts';
export * from './puente.ts';
export * from './salto.ts';
export * from './tronco.ts';

/**
 * The rules' version: a change to any of them bumps it, and so does a microgame that comes or goes; the vectors are
 * made again.
 * 2: no Estaciona; a level adds events in the same seconds; a shorter order and payoff; speeds up to ×2.0.
 * 3: each microgame goes on past its goal until its time is up, and each moment cleared past it is a point
 * (`extra`, `tally`); La cuerda's and Carril's last moment is past the goal.
 * 4: Apila is the tower that is cut: what overhangs falls, the next box is as wide as what was kept, a perfect drop is
 * not cut and from the second in a row gives width back, and what would be narrower than `least` falls whole.
 * 5: two new microgames, held and let go: El puente (a stick that falls across the gap) and El salto cargado (a charged
 * jump to the next platform). The others' rules are as in 4.
 * 6: two more: Clavar en el tronco (a tap throws a knife at a turning log, and one that hits a knife already stuck
 * bounces off) and Bajar rompiendo (hold to smash down a turning tower of rings, through the gaps of the black ones).
 * The others' rules are as in 5.
 * 7: no Bajar rompiendo. The others' rules are as in 6.
 * 8: each microgame says how it is played (`control`: tap or hold), which a copy reads to show it. The rules and the
 * vectors are as in 7.
 * 9: taps alone: Infla's balloon, El puente's stick and El salto's charge grow by themselves, and a tap ends them (no
 * `control`). A miss costs the microgame but never ends it: a pause, and it goes on (goal.ts). Longer: 6 s of play (7 s
 * in Apila), a longer order and payoff, and speeds up to ×1.4 alone.
 */
export const SIM_VERSION = 9;

export const TICKS_PER_SECOND = 60;

/**
 * The most inputs one microgame's log may have. A microgame played to the end, every moment past the goal too, takes
 * fewer than a quarter of them; a phone stops listening past them, so its log is never refused for its length.
 */
export const MAX_EVENTS = 64;

/** Before each microgame, its order ("¡Infla!"), and after it, its payoff: ticks at ×1.0 (1 s and 0.7 s). */
export const ORDER_TICKS = 60;
export const PAYOFF_TICKS = 42;

export interface States {
	infla: InflaState;
	cuerda: CuerdaState;
	carril: CarrilState;
	apila: ApilaState;
	puente: PuenteState;
	salto: SaltoState;
	tronco: TroncoState;
}

export const MICROGAME: { readonly [K in MicrogameId]: Microgame<States[K]> } = {
	infla,
	cuerda,
	carril,
	apila,
	puente,
	salto,
	tronco,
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
export function simulate<S extends Playing>(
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

/** What a log gives: passed or not, the precision (0 to 1000), the points past the goal and the hash of the final state. */
export interface Result {
	readonly passed: boolean;
	readonly precision: number;
	readonly extra: number;
	readonly hash: number;
}

function resultOf<S extends Playing>(game: Microgame<S>, seed: number, level: Level, speed: number, log: Log): Result {
	const state = simulate(game, seed, level, speed, log);
	const { passed, precision, extra } = game.outcome(state);
	return { passed, precision, extra, hash: hashOf(game.fields(state)) };
}

/** Microgame [id] played from [seed] at [level] and [speed] with [log] (a valid one). */
export function run(id: MicrogameId, seed: number, level: Level, speed: number, log: Log): Result {
	switch (id) {
		case 'infla':
			return resultOf(infla, seed, level, speed, log);
		case 'cuerda':
			return resultOf(cuerda, seed, level, speed, log);
		case 'carril':
			return resultOf(carril, seed, level, speed, log);
		case 'apila':
			return resultOf(apila, seed, level, speed, log);
		case 'puente':
			return resultOf(puente, seed, level, speed, log);
		case 'salto':
			return resultOf(salto, seed, level, speed, log);
		case 'tronco':
			return resultOf(tronco, seed, level, speed, log);
	}
}
