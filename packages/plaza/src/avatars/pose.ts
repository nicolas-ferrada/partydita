// How an avatar's body looks on one frame, from its state and the plaza's clock: its walk cycle,
// and while it stands, its idle life (breathing, blinking and a small sway).
import type { AvatarView } from './crowd';

/** One avatar's body on one frame, which the meshes draw. */
export interface Pose {
	x: number;
	y: number;
	z: number;
	/** Which way it faces, in radians: 0 faces +z. */
	facing: number;
	/** How far it tilts forward, in radians. */
	lean: number;
	/** How far it rolls to its side, in radians. */
	sway: number;
	/** Its breath, from -1 (out) to 1 (in): a slight squash and stretch. */
	breath: number;
	/** How far its walk lifts it, in metres. */
	hop: number;
	/** How open its eyes are, from closed (near 0) to 1. */
	eyes: number;
	/** How far each arm is raised from its side, in radians: left, then right. */
	readonly arms: [number, number];
	/** How far each raised arm swings forward from straight out, in radians: left, then right. */
	readonly reach: [number, number];
	/** How far each foot is ahead of where it stands, in metres: left, then right. */
	readonly feet: [number, number];
	/** How big it stands, from nothing (0) to its full size (1): it grows in as it appears. */
	scale: number;
	/**
	 * How far the whole of it, its feet too, tips over about its middle (`TIP_PIVOT`), in radians:
	 * back when negative. Only a stunt tips it.
	 */
	tip: number;
	/** How far it's squashed: 0.2 a fifth shorter and wider, stretched taller when negative. */
	squash: number;
	/** How far what it wears on its head jumps up off it, in metres. */
	hat: number;
}

export const restPose = (): Pose => ({
	x: 0,
	y: 0,
	z: 0,
	facing: 0,
	lean: 0,
	sway: 0,
	breath: 0,
	hop: 0,
	eyes: 1,
	arms: [0, 0],
	reach: [0, 0],
	feet: [0, 0],
	scale: 1,
	tip: 0,
	squash: 0,
	hat: 0,
});

/** How long a blink takes, in seconds, and how open the eyes are at its middle. */
const BLINK = 0.14;
const SHUT = 0.12;

/** How the eyes open over a blink that started `age` seconds ago: shut quickly, open a bit slower. */
export function eyesAt(age: number): number {
	if (age < 0 || age >= BLINK) return 1;
	const closing = BLINK * 0.4;
	const shut = age < closing ? age / closing : 1 - (age - closing) / (BLINK - closing);
	return 1 - (1 - SHUT) * shut;
}

/** The walk cycle's size: each foot's swing, the lift and each arm's swing. */
const STEP = { swing: 0.08, hop: 0.05, arms: 0.15 } as const;
/** How far forward a seated avatar puts its feet, in metres. */
const SEATED_FEET = 0.12;
/** The idle sway's roll, in radians, and how fast it goes, in radians of its cycle a second. */
export const SWAY = 0.035;
export const SWAY_RATE = 0.9;
/**
 * The idle breath: how fast it goes, in radians of its cycle a second, and how far, at its deepest,
 * it stretches the body up and narrows it, as shares of its size.
 */
export const BREATH = { rate: 2.2, up: 0.025, across: 0.015 } as const;

/**
 * Writes the avatar's pose at `time` into `out`. `idle` scales the idle life: 1 as it is, smaller
 * when the player asked for less motion.
 */
export function poseAt(a: AvatarView, time: number, idle: number, out: Pose): void {
	const gait = Math.min(1, Math.max(0, a.speed.value / a.cruise));
	const still = (1 - gait) * idle;
	const swing = Math.sin(a.stride);
	const sit = Math.min(1, Math.max(0, a.sit.value));
	out.x = a.x;
	out.y = a.height.value;
	out.z = a.z;
	out.facing = a.facing.value;
	out.lean = a.lean.value;
	out.sway = still * SWAY * Math.sin(time * SWAY_RATE + a.phase * 1.7);
	out.breath = still * Math.sin(time * BREATH.rate + a.phase);
	out.hop = gait * Math.abs(swing) * STEP.hop;
	out.eyes = eyesAt(time - a.blinked);
	const lift = gait * Math.max(0, swing) * STEP.arms;
	out.arms[0] = a.arms[0].value + lift;
	out.arms[1] = a.arms[1].value + lift;
	out.reach[0] = a.reach[0].value;
	out.reach[1] = a.reach[1].value;
	out.feet[0] = gait * swing * STEP.swing + sit * SEATED_FEET;
	out.feet[1] = -gait * swing * STEP.swing + sit * SEATED_FEET;
	out.tip = 0;
	out.squash = 0;
	out.hat = 0;
}
