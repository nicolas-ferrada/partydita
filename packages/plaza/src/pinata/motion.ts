// How the piñata moves, worked out without Three.js: its sway on its rope, the points it has left as
// it takes hits, and the candy and the confetti that fall out of it. None of it decides anything: the
// room counts the hits, and this only draws them.
import { PINATA, STAGE } from '../layout';
import { between, type Random } from '../random';

/** From the arm to the top of the piñata's body, in metres. */
export const ROPE = 0.95;
/** The piñata's body's radius, in metres. */
export const BODY = 0.36;
/** How far from the spot it hangs over a player still stands within reach of it, in metres. */
export const REACH = 1.6;

/**
 * How the piñata hangs on its rope: how far it leans toward +x and +z, in radians, and how far it
 * has turned about the rope, with how fast each goes.
 */
export interface Sway {
	x: number;
	z: number;
	turn: number;
	vx: number;
	vz: number;
	vturn: number;
}

// A pendulum from the arm to the body's middle: about 2.3 s a swing, dying down over a few. Its
// rope twisted, it turns back more slowly, and stops sooner.
const SWING = Math.sqrt(9.8 / (ROPE + BODY));
const DAMPING = 0.12;
const TWIST = 1.6;
const TWIST_DAMPING = 0.3;
/** How fast a hit swings it, in radians a second: about 20° out at most. */
export const PUSH = 0.9;
/** How fast a hit turns it about its rope, in radians a second. */
export const SPIN = 2.2;
/** The furthest it leans, however many hits come at once. */
export const MOST_LEAN = 0.6;
// Steps short enough to stay steady on a slow frame.
const STEP = 1 / 120;
const LONGEST_FRAME = 0.1;

export const stillSway = (): Sway => ({ x: 0, z: 0, turn: 0, vx: 0, vz: 0, vturn: 0 });

/** Swings and turns `sway` on by `dt` seconds, slowing as it goes. */
export function swayStep(sway: Sway, dt: number): void {
	const time = Math.min(Math.max(0, dt), LONGEST_FRAME);
	const steps = Math.ceil(time / STEP);
	const h = steps > 0 ? time / steps : 0;
	for (let i = 0; i < steps; i++) {
		sway.vx += (-SWING * SWING * sway.x - 2 * DAMPING * SWING * sway.vx) * h;
		sway.vz += (-SWING * SWING * sway.z - 2 * DAMPING * SWING * sway.vz) * h;
		sway.vturn += (-TWIST * TWIST * sway.turn - 2 * TWIST_DAMPING * TWIST * sway.vturn) * h;
		sway.x = clampLean(sway.x + sway.vx * h);
		sway.z = clampLean(sway.z + sway.vz * h);
		sway.turn += sway.vturn * h;
	}
}

const clampLean = (lean: number): number => Math.min(MOST_LEAN, Math.max(-MOST_LEAN, lean));

/**
 * A hit from whoever stands at `from`: it swings away from them, and turns about its rope, one way
 * from their right of it and the other from their left. From right under it, or from nowhere known,
 * it swings toward the plaza's front.
 */
export function swayHit(sway: Sway, from: { readonly x: number; readonly z: number } | null): void {
	const dx = from === null ? 0 : PINATA.x - from.x;
	const dz = from === null ? 0 : PINATA.z - from.z;
	const d = Math.hypot(dx, dz);
	const away = d > 0.05 ? { x: dx / d, z: dz / d } : { x: 0, z: 1 };
	sway.vx += away.x * PUSH;
	sway.vz += away.z * PUSH;
	sway.vturn += (away.x < 0 ? -1 : 1) * SPIN;
}

/**
 * How many of its `points` a piñata has left with `hits` of the `of` that break it: one goes for
 * every share of the hits, so that the room sees it wear, and the last stays on until it breaks.
 */
export function pointsLeft(hits: number, of: number, points: number): number {
	if (!(of > 0) || !(hits > 0)) return points;
	const lost = Math.floor((Math.min(hits, of) * points) / of);
	return Math.max(1, points - lost);
}

/** Whether someone at (x, z) stands within reach of the piñata. */
export const withinReach = (x: number, z: number): boolean =>
	Math.hypot(x - PINATA.x, z - PINATA.z) <= REACH;

/** What falls out of the piñata: a wrapped candy, which bounces and rests, or a flake of confetti. */
export type PieceKind = 'candy' | 'confetti';

/** A piece that falls, on the plaza's ground, from a pool of them that's used over and over. */
export interface Piece {
	readonly kind: PieceKind;
	x: number;
	y: number;
	z: number;
	vx: number;
	vy: number;
	vz: number;
	/** How far it has turned, in radians, about its own axis, and how fast it turns. */
	turn: number;
	spin: number;
	/** The axis it turns about, a unit vector. */
	ax: number;
	ay: number;
	az: number;
	/** How long it has been out, and how long it stays, in seconds: done once its age reaches it. */
	age: number;
	life: number;
	/** Where its fall started, for a flake's flutter. */
	readonly phase: number;
}

/** How long a piece shrinks away at the end of its life, in seconds. */
export const SHRINK = 0.4;
/** A candy's half height, which it rests on. */
export const CANDY_REST = 0.05;
/** A flake's half thickness, which it rests on. */
export const FLAKE_REST = 0.004;
const GRAVITY = 9.8;
/** How quickly the air slows a flake, a second: it drifts down at about a metre a second. */
const FLAKE_DRAG = 8;
/** How much of its speed a candy keeps as it bounces, and how slow it has to be to rest. */
const BOUNCE = 0.35;
const RESTS_UNDER = 0.8;

/** A pool of `count` pieces of `kind`, all done, which a burst sends out. */
export function piecePool(kind: PieceKind, count: number, random: Random): Piece[] {
	return Array.from({ length: count }, () => ({
		kind,
		x: 0,
		y: 0,
		z: 0,
		vx: 0,
		vy: 0,
		vz: 0,
		turn: 0,
		spin: 0,
		ax: 0,
		ay: 1,
		az: 0,
		age: 0,
		life: 0,
		phase: random() * Math.PI * 2,
	}));
}

/** Whether a piece is out now. */
export const isOut = (piece: Piece): boolean => piece.age < piece.life;

/**
 * Sends up to `count` of the pool's pieces that are done out from (x, y, z), each its own way, up and
 * out; with `still`, as with less motion, each lies at once where it would come to rest under it,
 * and stays still. Says how many went.
 */
export function burst(
	pool: readonly Piece[],
	count: number,
	at: { readonly x: number; readonly y: number; readonly z: number },
	random: Random,
	still: boolean,
): number {
	let sent = 0;
	for (const piece of pool) {
		if (sent >= count) break;
		if (isOut(piece)) continue;
		sent += 1;
		const confetti = piece.kind === 'confetti';
		const angle = random() * Math.PI * 2;
		const out = confetti ? between(random, 0.6, 2.4) : between(random, 0.8, 2.1);
		piece.x = at.x;
		piece.y = at.y;
		piece.z = at.z;
		piece.vx = Math.cos(angle) * out;
		piece.vz = Math.sin(angle) * out;
		piece.vy = confetti ? between(random, 1.8, 3.6) : between(random, 0.8, 2.4);
		const ax = random() - 0.5;
		const ay = random() - 0.5;
		const az = random() - 0.5;
		const length = Math.hypot(ax, ay, az) || 1;
		piece.ax = ax / length;
		piece.ay = ay / length;
		piece.az = az / length;
		piece.turn = random() * Math.PI * 2;
		piece.spin = confetti ? between(random, 6, 14) : between(random, 4, 9);
		piece.age = 0;
		piece.life = confetti ? between(random, 2.6, 3.4) : between(random, 4, 5);
		if (still) {
			// Where it would lie, near the spot under the piñata.
			piece.x += piece.vx * 0.5;
			piece.z += piece.vz * 0.5;
			piece.y = floorAt(piece.x, piece.z, at.y) + restOf(piece);
			piece.vx = piece.vy = piece.vz = piece.spin = 0;
		}
	}
	return sent;
}

const restOf = (piece: Piece): number => (piece.kind === 'candy' ? CANDY_REST : FLAKE_REST);

/**
 * The ground under (x, z) for something at height `y`: the stage's deck where it comes down onto it,
 * and otherwise the paving.
 */
export function floorAt(x: number, z: number, y: number): number {
	const onStage = x >= STAGE.x0 && x <= STAGE.x1 && z >= STAGE.zb && z <= STAGE.zf;
	return onStage && y >= STAGE.h ? STAGE.h : 0;
}

/**
 * Moves every piece that's out on by `dt` seconds: a candy falls, bounces once or twice and rests; a
 * flake drifts down, fluttering, and rests where it lands. Each ages, and is done at the end of its
 * life. Says whether any is still out.
 */
export function stepPieces(pool: readonly Piece[], dt: number): boolean {
	const time = Math.min(Math.max(0, dt), LONGEST_FRAME);
	let any = false;
	for (const piece of pool) {
		if (!isOut(piece)) continue;
		piece.age += time;
		if (!isOut(piece)) continue;
		any = true;
		const resting = piece.vx === 0 && piece.vy === 0 && piece.vz === 0;
		if (resting) continue;
		if (piece.kind === 'confetti') {
			const slow = Math.exp(-FLAKE_DRAG * time);
			piece.vx *= slow;
			piece.vz *= slow;
			// Toward its fall's own pace, gravity against the air.
			const fall = -GRAVITY / FLAKE_DRAG;
			piece.vy = fall + (piece.vy - fall) * slow;
			const flutter = Math.sin(piece.age * 7 + piece.phase) * 0.35;
			piece.x += (piece.vx + flutter * piece.ax) * time;
			piece.z += (piece.vz + flutter * piece.az) * time;
		} else {
			piece.vy -= GRAVITY * time;
			piece.x += piece.vx * time;
			piece.z += piece.vz * time;
		}
		piece.y += piece.vy * time;
		piece.turn += piece.spin * time;
		const floor = floorAt(piece.x, piece.z, piece.y + restOf(piece)) + restOf(piece);
		if (piece.y > floor) continue;
		piece.y = floor;
		if (piece.kind === 'candy' && -piece.vy > RESTS_UNDER) {
			piece.vy = -piece.vy * BOUNCE;
			piece.vx *= BOUNCE * 1.5;
			piece.vz *= BOUNCE * 1.5;
			piece.spin *= 0.5;
		} else {
			piece.vx = piece.vy = piece.vz = piece.spin = 0;
		}
	}
	return any;
}

/** How big a piece shows, from 1 down to 0 as it shrinks away at its life's end. */
export function pieceSize(piece: Piece): number {
	if (!isOut(piece)) return 0;
	return Math.min(1, (piece.life - piece.age) / SHRINK);
}

/** How long a new piñata takes to roll down from the arm, in seconds. */
export const HANG_SECONDS = 0.7;

/**
 * How big a new piñata shows, `age` seconds after it starts to hang: it rolls down from the arm on
 * its rope, from nothing to a little past whole, and back.
 */
export function hangScale(age: number): number {
	if (!(age < HANG_SECONDS)) return 1;
	const t = Math.max(0, age) / HANG_SECONDS;
	// Back-out easing.
	const c = 1.70158;
	return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
}
