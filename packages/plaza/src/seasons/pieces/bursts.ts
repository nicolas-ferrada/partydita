// Where fireworks are over the stage at a time on the plaza's clock: each shell rises from behind the
// stage, bursts into sparks that fly out, fall and fade, and waits to go up again, somewhere else.
// Everything is worked out from the time alone, so nothing builds up from frame to frame.
import { STAGE } from '../../layout';
import { between, createRandom } from '../../random';
import type { At } from './strings';

/** How many shells are up at once, at most, each on its own beat. */
export const SHELLS = 5;
/** How many sparks a shell bursts into. */
export const SPARKS = 48;
/** How long a shell takes to rise, its sparks to fade, and the whole round, in seconds. */
export const RISE = 1.1;
export const FADE = 1.9;
const ROUND = 3.6;

/** How fast sparks fly out, how quickly the air slows them, and how fast they fall. */
const SPEED = 2.7;
const DRAG = 1.6;
const FALL = 0.8;

/**
 * Where shells burst: behind the stage and the houses beside it, toward the middle, where a phone's
 * view of the plaza sees them too, and low enough for the plaza view, which looks down from high
 * over its front, to show them in the sky over the roofs rather than above the screen.
 */
const BURSTS = {
	x0: STAGE.x0 - 4,
	x1: STAGE.x1 + 1,
	y0: 3.7,
	y1: 5.1,
	z0: -12.2,
	z1: -10.6,
} as const;

/** Directions spread evenly over a sphere, one for each spark. */
export const DIRECTIONS: readonly At[] = Array.from({ length: SPARKS }, (_, i) => {
	const y = 1 - (2 * (i + 0.5)) / SPARKS;
	const r = Math.sqrt(1 - y * y);
	const angle = i * Math.PI * (3 - Math.sqrt(5));
	return { x: Math.cos(angle) * r, y, z: Math.sin(angle) * r };
});

/** A shell in flight: where it went up from, where it bursts, and which of the colors it is. */
export interface Shell {
	readonly from: At;
	readonly burst: At;
	readonly color: number;
	/** How long since it went up, in seconds. */
	readonly age: number;
}

/** Shell `i` at `time`, on its round then, with `colors` colors to pick from. */
export function shellAt(i: number, time: number, colors: number): Shell {
	const beat = time + (i * ROUND) / SHELLS;
	const round = Math.floor(beat / ROUND);
	// The same round of the same shell bursts in the same place on every frame.
	const random = createRandom((round * SHELLS + i) * 7919 + 13);
	const burst = {
		x: between(random, BURSTS.x0, BURSTS.x1),
		y: between(random, BURSTS.y0, BURSTS.y1),
		z: between(random, BURSTS.z0, BURSTS.z1),
	};
	const from = { x: burst.x + between(random, -0.6, 0.6), y: STAGE.h, z: burst.z + 1.2 };
	const color = Math.floor(random() * colors);
	return { from, burst, color, age: beat - round * ROUND };
}

/** Where a rising shell is, `t` of the way up, slowing as it climbs. */
export function risingAt({ from, burst }: Shell, t: number): At {
	const k = 1 - (1 - t) * (1 - t);
	return {
		x: from.x + (burst.x - from.x) * k,
		y: from.y + (burst.y - from.y) * k,
		z: from.z + (burst.z - from.z) * k,
	};
}

/** Where a spark flying `direction` is, `age` seconds after its shell burst at `burst`. */
export function sparkAt(burst: At, direction: At, age: number): At {
	const out = (SPEED * (1 - Math.exp(-DRAG * age))) / DRAG;
	return {
		x: burst.x + direction.x * out,
		y: burst.y + direction.y * out - 0.5 * FALL * age * age,
		z: burst.z + direction.z * out,
	};
}

/** How bright the sparks are `age` seconds after the burst: whole at first, out once they've faded. */
export function sparkLight(age: number): number {
	if (age < 0 || age >= FADE) return 0;
	return (1 - age / FADE) ** 1.6;
}
