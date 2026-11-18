// The ball's roll from a kick: where it is any time after, as it slows and bounces off the plaza's
// edges and whatever stands on its paving, the same obstacles walking keeps clear of. It decides
// nothing, so each device works it out from the same kick, the room's, and lands it in the same
// place: step by fixed step, never by the frames a device draws.
import { BALL_SPOT } from '../layout';
import type { Bounds, Obstacle } from '../nav/grid';
import { BOUNDS, OBSTACLES } from '../nav/walkable';
import type { Place } from '../walk';

/** A kick of the ball: where it was, which way and how hard. */
export interface BallKick {
	/** Where the ball was as it was kicked, on the ground. */
	readonly at: Place;
	/** Which way, in degrees: 0 toward +x and 90 toward +z, as a walk's heading. */
	readonly heading: number;
	/** How hard, from 0 to 1. */
	readonly power: number;
}

/** The ball, and how it rolls. */
export const BALL = {
	/** Its radius, in metres: about half an avatar's height across. */
	radius: 0.2,
	/** How fast a kick at full power sends it, in metres per second. */
	speed: 9,
	/**
	 * How much it slows by itself: so many metres per second each second, and that share of its
	 * speed each second, so that a hard kick crosses the plaza and a nudge rolls a few metres.
	 */
	friction: 1.4,
	drag: 0.45,
	/** The share of its speed into what it hits that it bounces back with. */
	bounce: 0.6,
} as const;

/** The step it rolls by, in seconds: short enough that it never passes through a lamp post. */
export const STEP = 1 / 120;

/** The longest it rolls, in seconds, past which it rests wherever it is. */
const LONGEST = 20;

/** What the ball rolls within and bounces off. */
export interface Solid {
	/** Where its middle may go, before its radius. */
	readonly bounds: Bounds;
	/** What stands in its way, without unions. */
	readonly obstacles: readonly Obstacle[];
}

/** The obstacles `obstacles` is made of, each union taken apart. */
function parts(obstacles: readonly Obstacle[]): Obstacle[] {
	return obstacles.flatMap((o) => (o.kind === 'union' ? parts(o.parts) : [o]));
}

/** The plaza, as the ball rolls in it: the paving walking keeps to, and what stands on it. */
export const PLAZA: Solid = { bounds: BOUNDS, obstacles: parts(OBSTACLES) };

/**
 * The plaza with `ground` taken up too, as a season's pieces take it while they stand, which walking
 * keeps off as well.
 */
export const plazaWith = (ground: readonly Obstacle[]): Solid =>
	ground.length === 0
		? PLAZA
		: { bounds: PLAZA.bounds, obstacles: [...PLAZA.obstacles, ...parts(ground)] };

/** How far from an obstacle a point is, negative within it, and the way out of it there. */
interface Away {
	distance: number;
	nx: number;
	nz: number;
}

const DEG = Math.PI / 180;

/** Sets `out` to the way (x, z) points, made one long, or to +x when it points nowhere. */
function unit(x: number, z: number, out: Away): void {
	const length = Math.sqrt(x * x + z * z);
	if (length > 0) {
		out.nx = x / length;
		out.nz = z / length;
	} else {
		out.nx = 1;
		out.nz = 0;
	}
}

/** Sets `out` to how far (x, z) is from `o`, and the way out of it from there. */
export function awayFrom(o: Obstacle, x: number, z: number, out: Away): void {
	switch (o.kind) {
		case 'circle': {
			const dx = x - o.x;
			const dz = z - o.z;
			out.distance = Math.sqrt(dx * dx + dz * dz) - o.r;
			unit(dx, dz, out);
			return;
		}
		case 'rect': {
			const dx = x - o.x;
			const dz = z - o.z;
			const qx = Math.abs(dx) - o.hx;
			const qz = Math.abs(dz) - o.hz;
			if (qx > 0 && qz > 0) {
				// Past a corner: from the corner.
				out.distance = Math.sqrt(qx * qx + qz * qz);
				unit(Math.sign(dx) * qx, Math.sign(dz) * qz, out);
			} else if (qx > qz) {
				out.distance = qx;
				out.nx = dx < 0 ? -1 : 1;
				out.nz = 0;
			} else {
				out.distance = qz;
				out.nx = 0;
				out.nz = dz < 0 ? -1 : 1;
			}
			return;
		}
		case 'arc': {
			const dx = x - o.x;
			const dz = z - o.z;
			const length = Math.sqrt(dx * dx + dz * dz);
			const mx = Math.cos(o.middle * DEG);
			const mz = Math.sin(o.middle * DEG);
			// Within its sweep, from its middle line, straight out from its centre.
			if (mx * dx + mz * dz >= length * Math.cos(o.sweep * DEG)) {
				out.distance = Math.abs(length - o.r) - o.half;
				const outward = length >= o.r ? 1 : -1;
				unit(dx * outward, dz * outward, out);
				return;
			}
			// Past an end, from that end of its middle line: the end round the side it lies on.
			const side = mx * dz - mz * dx >= 0 ? 1 : -1;
			const end = (o.middle + side * o.sweep) * DEG;
			const ex = x - (o.x + o.r * Math.cos(end));
			const ez = z - (o.z + o.r * Math.sin(end));
			out.distance = Math.sqrt(ex * ex + ez * ez) - o.half;
			unit(ex, ez, out);
			return;
		}
		case 'union':
			// Taken apart before it rolls (`PLAZA`): the nearest of its parts.
			out.distance = Number.POSITIVE_INFINITY;
			for (const part of o.parts) {
				const near: Away = { distance: 0, nx: 0, nz: 0 };
				awayFrom(part, x, z, near);
				if (near.distance < out.distance) Object.assign(out, near);
			}
			return;
	}
}

/** The ball on its way: where it is and how fast it goes, in metres and metres per second. */
interface Moving {
	x: number;
	z: number;
	vx: number;
	vz: number;
}

/**
 * Keeps the ball out of `solid`: back within its bounds, and out of each obstacle it went into,
 * bouncing off what it hit with BALL.bounce of its speed into it.
 */
function collide(ball: Moving, solid: Solid, away: Away): void {
	const r = BALL.radius;
	const { x0, x1, z0, z1 } = solid.bounds;
	if (ball.x < x0 + r) {
		ball.x = x0 + r;
		if (ball.vx < 0) ball.vx = -ball.vx * BALL.bounce;
	} else if (ball.x > x1 - r) {
		ball.x = x1 - r;
		if (ball.vx > 0) ball.vx = -ball.vx * BALL.bounce;
	}
	if (ball.z < z0 + r) {
		ball.z = z0 + r;
		if (ball.vz < 0) ball.vz = -ball.vz * BALL.bounce;
	} else if (ball.z > z1 - r) {
		ball.z = z1 - r;
		if (ball.vz > 0) ball.vz = -ball.vz * BALL.bounce;
	}
	for (const o of solid.obstacles) {
		awayFrom(o, ball.x, ball.z, away);
		if (away.distance >= r) continue;
		const { nx, nz } = away;
		const into = ball.vx * nx + ball.vz * nz;
		ball.x += nx * (r - away.distance);
		ball.z += nz * (r - away.distance);
		if (into < 0) {
			ball.vx -= (1 + BALL.bounce) * into * nx;
			ball.vz -= (1 + BALL.bounce) * into * nz;
		}
	}
}

/** The ball's roll from a kick, worked out whole as it's kicked. */
export interface Roll {
	/** Sets `out` to where the ball is `t` seconds after the kick: where it rests, once it does. */
	at(t: number, out: { x: number; z: number }): void;
	/**
	 * Sets `out` to where the ball is after `n` of its steps (STEP), as it was worked out: where it
	 * starts before the first, and where it rests past the last.
	 */
	stepAt(n: number, out: { x: number; z: number }): void;
	/** How many steps it rolls, before it rests. */
	readonly steps: number;
	/** How long it rolls, in seconds, before it rests. */
	readonly rolls: number;
	/** Where it rests. */
	readonly rest: Place;
}

/**
 * How the ball rolls from `kick`, within `solid`: from where it was kicked, kept out of whatever
 * stands there, at `BALL.speed` times the kick's power, slowing by itself, bouncing off what it hits,
 * until it rests. The same kick rolls the same way on every device, step by step.
 */
export function rollFrom(kick: BallKick, solid: Solid = PLAZA): Roll {
	const away: Away = { distance: 0, nx: 0, nz: 0 };
	const speed = BALL.speed * Math.min(1, Math.max(0, kick.power));
	const ball: Moving = {
		x: kick.at.x,
		z: kick.at.z,
		vx: speed * Math.cos(kick.heading * DEG),
		vz: speed * Math.sin(kick.heading * DEG),
	};
	collide(ball, solid, away);
	const steps: number[] = [ball.x, ball.z];
	for (let n = 0; n < LONGEST / STEP; n++) {
		const now = Math.sqrt(ball.vx * ball.vx + ball.vz * ball.vz);
		const slower = now - (BALL.friction + BALL.drag * now) * STEP;
		if (slower <= 0) break;
		ball.vx *= slower / now;
		ball.vz *= slower / now;
		ball.x += ball.vx * STEP;
		ball.z += ball.vz * STEP;
		collide(ball, solid, away);
		steps.push(ball.x, ball.z);
	}
	// Kept as they were worked out: the room's kick lands every device's ball on the same spot.
	const path = Float64Array.from(steps);
	const last = path.length / 2 - 1;
	const rest: Place = { x: path[last * 2] ?? ball.x, z: path[last * 2 + 1] ?? ball.z };
	return {
		steps: last,
		rolls: last * STEP,
		rest,
		stepAt(n, out) {
			const i = Math.min(last, Math.max(0, Math.floor(n)));
			out.x = path[i * 2] ?? rest.x;
			out.z = path[i * 2 + 1] ?? rest.z;
		},
		at(t, out) {
			const along = t / STEP;
			if (!(along > 0)) {
				out.x = path[0] ?? rest.x;
				out.z = path[1] ?? rest.z;
				return;
			}
			if (along >= last) {
				out.x = rest.x;
				out.z = rest.z;
				return;
			}
			const i = Math.floor(along);
			const f = along - i;
			const x = path[i * 2] ?? rest.x;
			const z = path[i * 2 + 1] ?? rest.z;
			out.x = x + ((path[i * 2 + 2] ?? x) - x) * f;
			out.z = z + ((path[i * 2 + 3] ?? z) - z) * f;
		},
	};
}

/** The ball at its spot, where it rests until anyone kicks it. */
export const AT_SPOT: Roll = rollFrom({ at: BALL_SPOT, heading: 0, power: 0 });

/** How the ball hops as it's kicked: a share of its power up, and how much each bounce keeps. */
const HOP = { speed: 2.4, keeps: 0.45, gravity: 9.8, least: 0.3 } as const;

/**
 * How high over the ground the ball hops `t` seconds after a kick of `power`: up by HOP.speed times
 * its power, falling back and bouncing lower each time, until a bounce would lift it less than a
 * centimetre or so. Only for show: where it rolls is the same whether it hops or not.
 */
export function hopAt(power: number, t: number): number {
	let up = HOP.speed * Math.min(1, Math.max(0, power));
	let from = 0;
	while (up >= HOP.least && t >= from) {
		const lasts = (2 * up) / HOP.gravity;
		if (t < from + lasts) {
			const s = t - from;
			return up * s - (HOP.gravity * s * s) / 2;
		}
		from += lasts;
		up *= HOP.keeps;
	}
	return 0;
}
