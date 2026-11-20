// The gestures an avatar plays for a moment, as a member makes them in the plaza: each one how the
// body moves over its own pose for a couple of seconds, easing in from it and back out to it, so
// that nothing snaps, as a function of the time since it started. With less motion, a gesture holds
// its shape still rather than move to and fro, and never lifts the avatar.
import { ARM, type Mood } from './design';
import { restPose, type Pose } from './pose';

/** The gestures the plaza draws, by name. */
export const GESTURES = ['wave', 'clap', 'dance', 'laugh', 'cheer', 'bow', 'cumbia'] as const;
export type GestureName = (typeof GESTURES)[number];

/** How long a gesture plays, in seconds: long enough to read across the plaza, short of a phrase. */
export const GESTURE_SECONDS = 2.4;

/** How long it takes to ease in from the avatar's own pose, and back out to it, in seconds. */
const EASE_IN = 0.2;
const EASE_OUT = 0.35;

/** How far into a gesture its shape is all the way in, in seconds: halfway. */
export const GESTURE_PEAK = GESTURE_SECONDS / 2;

/** How a gesture holds the body at one moment: what it eases toward from the avatar's own pose. */
interface Shape {
	readonly arms: readonly [number, number];
	readonly reach: readonly [number, number];
	readonly lean: number;
	readonly sway: number;
	/** How far it lifts the body, in metres, over its own: never while it sits. */
	readonly hop: number;
	/** How far it turns from where it faces, in radians. */
	readonly turn: number;
}

/**
 * Each gesture: its mood, and its shape at a moment, where `beat` swings from -1 to 1 and back at the
 * gesture's pace, and `lift` rises from 0 to 1 and back as often, on each swing's way: both stay at
 * 0 with less motion. The avatars' arms are short, so the body carries most of each gesture, to read
 * from across the plaza.
 */
const SHAPES: {
	readonly [G in GestureName]: {
		readonly mood: Mood;
		/** How many times a second it swings. */
		readonly pace: number;
		readonly shape: (beat: number, lift: number) => Shape;
	};
} = {
	// One arm raised high, waving from side to side, the body swaying with it.
	wave: {
		mood: 'happy',
		pace: 2.5,
		shape: (beat) => ({
			arms: [ARM.down, ARM.up - 0.2 + 0.4 * beat],
			reach: [0, 0.25],
			lean: 0,
			sway: 0.09 * beat,
			hop: 0,
			turn: 0,
		}),
	},
	// Both arms out before it, the hands meeting and parting.
	clap: {
		mood: 'grin',
		pace: 3,
		shape: (beat, lift) => ({
			arms: [1.3, 1.3],
			reach: [1.6 + 0.25 * beat, 1.6 + 0.25 * beat],
			lean: 0.06,
			sway: 0,
			hop: 0.03 * lift,
			turn: 0,
		}),
	},
	// The arms going up and down in turn, the body rocking side to side and bouncing on the beat.
	dance: {
		mood: 'sing',
		pace: 1.6,
		shape: (beat, lift) => ({
			arms: [1.6 + 0.9 * beat, 1.6 - 0.9 * beat],
			reach: [0.3, 0.3],
			lean: 0,
			sway: 0.2 * beat,
			hop: 0.08 * lift,
			turn: 0.5 * beat,
		}),
	},
	// Leaning back, the hands on its belly, shaking with laughter.
	laugh: {
		mood: 'grin',
		pace: 4,
		shape: (beat, lift) => ({
			arms: [0.8, 0.8],
			reach: [1, 1],
			lean: -0.22 + 0.06 * beat,
			sway: 0.04 * beat,
			hop: 0.04 * lift,
			turn: 0,
		}),
	},
	// Both arms up, jumping for joy.
	cheer: {
		mood: 'wow',
		pace: 1.6,
		shape: (beat, lift) => ({
			arms: [ARM.up + 0.15 * beat, ARM.up + 0.15 * beat],
			reach: [0, 0],
			lean: -0.08,
			sway: 0,
			hop: 0.26 * lift,
			turn: 0,
		}),
	},
	// Bowing from the feet, one hand on its belly and the other swept back: one swing over the whole
	// gesture, so that it bows deepest halfway and comes back up. With less motion, it holds a bow.
	bow: {
		mood: 'happy',
		pace: 1 / GESTURE_SECONDS,
		shape: (_beat, lift) => ({
			arms: [1.1, 0.8],
			reach: [-0.6, 1.1],
			lean: 0.3 + 0.25 * lift,
			sway: 0,
			hop: 0,
			turn: 0,
		}),
	},
	// Both arms up and out, rocking from side to side, the arms and the hips the other way, three
	// times over the gesture, with a small bounce on each step.
	cumbia: {
		mood: 'sing',
		pace: 1.25,
		shape: (beat, lift) => ({
			arms: [ARM.up - 0.12 + 0.12 * beat, ARM.up - 0.12 - 0.12 * beat],
			reach: [0.25, 0.25],
			lean: 0.04,
			sway: 0.14 * beat,
			hop: 0.03 * lift,
			turn: 0.18 * beat,
		}),
	},
};

/**
 * The highest a gesture lifts a standing avatar, in metres: the room a frame that shows it whole
 * keeps over its head.
 */
export const GESTURE_LIFT = Math.max(...GESTURES.map((gesture) => SHAPES[gesture].shape(1, 1).hop));

/** Whether `name` is a gesture the plaza draws. */
export function isGesture(name: string): name is GestureName {
	return (GESTURES as readonly string[]).includes(name);
}

/** The face an avatar makes while it plays `gesture`. */
export function gestureMood(gesture: GestureName): Mood {
	return SHAPES[gesture].mood;
}

/** How far into its shape a gesture `age` seconds in is: 0 at its start and end, 1 between. */
export function gestureWeight(age: number): number {
	if (!(age > 0) || age >= GESTURE_SECONDS) return 0;
	const into = Math.min(1, age / EASE_IN);
	const out = Math.min(1, (GESTURE_SECONDS - age) / EASE_OUT);
	return smooth(Math.min(into, out));
}

/**
 * Writes `gesture`'s pose `age` seconds in over the avatar's own, `out`, as far as its weight goes:
 * the arms, the lean and the sway eased toward its shape, the lift added, unless it sits, and the
 * turn added to where it faces. With `still`, it holds its shape without swinging or lifting.
 */
export function gesturePose(
	gesture: GestureName,
	age: number,
	still: boolean,
	out: Pose,
	sit: number,
): void {
	const w = gestureWeight(age);
	if (w === 0) return;
	const { pace, shape } = SHAPES[gesture];
	const phase = 2 * Math.PI * pace * age;
	const beat = still ? 0 : Math.sin(phase);
	// Up and down once a swing, as a jump on each beat.
	const lift = still ? 0 : Math.abs(Math.sin(phase / 2));
	const s = shape(beat, lift);
	for (const k of [0, 1] as const) {
		out.arms[k] = mix(out.arms[k], s.arms[k], w);
		out.reach[k] = mix(out.reach[k], s.reach[k], w);
	}
	out.lean = mix(out.lean, s.lean, w);
	out.sway = mix(out.sway, s.sway, w);
	out.hop += w * s.hop * (1 - Math.min(1, Math.max(0, sit)));
	out.facing += w * s.turn;
}

/**
 * How `gesture` moves a standing avatar's whole body `age` seconds in, as `gesturePose` writes it over
 * one at rest: how far it lifts it, in metres, and leans and sways it, in radians. With `still`, as
 * `gesturePose`.
 */
export function gestureBody(
	gesture: GestureName,
	age: number,
	still: boolean,
): Pick<Pose, 'hop' | 'lean' | 'sway'> {
	const pose = restPose();
	gesturePose(gesture, age, still, pose, 0);
	return { hop: pose.hop, lean: pose.lean, sway: pose.sway };
}

const mix = (from: number, to: number, w: number): number => from + (to - from) * w;

/** Eases 0 to 1 in and out, as smoothstep does. */
const smooth = (x: number): number => x * x * (3 - 2 * x);
