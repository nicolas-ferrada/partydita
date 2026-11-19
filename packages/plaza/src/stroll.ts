// A stroll that every plaza plays the same, for whoever strolls the plaza with no walks of their own
// to pass on, as a room's bots: where they walk and when, from a seed of theirs and a clock every
// screen shares, so that every screen draws them in the same place without telling one another,
// and a screen that comes later places them where the others do. The client's entry loads it
// without the plaza, so nothing it imports may reach Three.js.
import { PLAYER_GAIT } from './avatars/gait';
import { pathLength, pointAlong } from './nav/along';
import type { NavGrid } from './nav/grid';
import { createPlazaGrid } from './nav/walkable';
import { between, createRandom, seedFrom, type Random } from './random';
import { distanceTo, REACH } from './reach';
import { TABLES } from './tables';
import type { Place, Walk } from './walk';

/**
 * How long each stretch of a stroll lasts, in milliseconds: a wait where the last one ended, the
 * walk to a place of its own, and a rest there. Longer than the longest walk across the plaza, and
 * the longest wait, together, so that a walk is over before the next one sets off.
 */
export const STRETCH_MS = 16_000;

/** The longest a stroller waits at a stretch's start before setting off: no two set off in step. */
export const WAIT_MS = 4_000;

/**
 * How far from a table's edge a stroll's places keep, in metres: out of reach of it, and a step
 * more, so that nobody takes a stroller standing there for one about to sit down.
 */
export const OFF_TABLES = REACH + 0.6;

/** How many places a stretch tries before it takes any free one. */
const TRIES = 30;

/** One walk of a stroll, from where the one before it ended. */
export interface StrollStep {
	readonly walk: Extract<Walk, { kind: 'walking' }>;
	/** When the walk set off, in milliseconds on the shared clock. */
	readonly began: number;
	/** When the next one sets off, on the same clock: always later than the time asked about. */
	readonly next: number;
}

// The same for every stroll, so built once, the first time one asks.
let built: NavGrid | undefined;
const plazaGrid = (): NavGrid => (built ??= createPlazaGrid());

/**
 * A place off the tables, on the ground a stroll keeps to, off the tables' seats, or failing that
 * any place on it, as `random` picks it.
 */
function placeFor(random: Random): Place {
	const grid = plazaGrid().strolling;
	const { x0, x1, z0, z1 } = grid.bounds;
	let free: Place | undefined;
	for (let tries = 0; tries < TRIES; tries++) {
		const x = between(random, x0, x1);
		const z = between(random, z0, z1);
		if (!grid.isFree(x, z)) continue;
		free ??= { x, z };
		if (TABLES.every((table) => distanceTo(table.footprint, x, z) >= OFF_TABLES)) return { x, z };
	}
	return free ?? grid.nearestFree((x0 + x1) / 2, (z0 + z1) / 2);
}

/**
 * Stretch `k` of `seed`'s stroll, whose stretches start `offset` of a stretch late: when its walk
 * sets off, and where to. The seed and the stretch alone decide both, the same on every device.
 */
function stretch(seed: string, offset: number, k: number): { setsOff: number; place: Place } {
	const random = createRandom(seedFrom(`${seed}#${k}`));
	const setsOff = (k + offset) * STRETCH_MS + random() * WAIT_MS;
	return { setsOff, place: placeFor(random) };
}

/**
 * The walk `seed`'s stroll has them on at `time`, in milliseconds on a clock every screen shares:
 * each stretch's walk sets off from where the one before it ended, so the stroll never jumps.
 */
export function strollAt(seed: string, time: number): StrollStep {
	// Each seed's stretches start at a time of its own, so that strollers don't set off together.
	const offset = createRandom(seedFrom(seed))();
	let k = Math.floor(time / STRETCH_MS - offset);
	let now = stretch(seed, offset, k);
	let next = stretch(seed, offset, k + 1);
	// Waiting to set off, the stretch before is still the one on.
	if (time < now.setsOff) {
		next = now;
		k -= 1;
		now = stretch(seed, offset, k);
	}
	const from = stretch(seed, offset, k - 1).place;
	return {
		walk: { kind: 'walking', at: from, to: now.place },
		began: now.setsOff,
		next: next.setsOff,
	};
}

/**
 * Where someone walking from `from` to `to` has got `seconds` after setting off: along the plaza's
 * paths, at the pace the plaza walks the room's members, and at `to` once they're there. Strolling,
 * as a stroll's walks do, the paths keep off the tables' seats; on the way to sit in one, not
 * `strolling`, they're those any walk takes.
 */
export function walkedTo(from: Place, to: Place, seconds: number, strolling = true): Place {
	const grid = plazaGrid();
	return pointAlong(strolling ? grid.strolling : grid, from, to, seconds * PLAYER_GAIT.speed);
}

/**
 * How long strolling from `from` to `to` takes along the plaza's paths, off the tables' seats, at
 * the pace the plaza walks the room's members, in milliseconds: when `walkedTo` has them there.
 */
export function walkTime(from: Place, to: Place): number {
	return (pathLength(plazaGrid().strolling, from, to) / PLAYER_GAIT.speed) * 1000;
}
