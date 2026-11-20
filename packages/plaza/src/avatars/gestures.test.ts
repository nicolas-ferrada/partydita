import { describe, expect, it } from 'vitest';
import { ARM, MOODS } from './design';
import {
	GESTURE_LIFT,
	GESTURE_PEAK,
	GESTURE_SECONDS,
	gestureBody,
	gestureMood,
	gesturePose,
	GESTURES,
	gestureWeight,
	isGesture,
	type GestureName,
} from './gestures';
import { restPose, type Pose } from './pose';

/** A standing avatar's own pose, its arms at rest. */
const standing = (): Pose => {
	const pose = restPose();
	pose.arms[0] = pose.arms[1] = ARM.down;
	return pose;
};

const posed = (gesture: GestureName, age: number, still = false, sit = 0): Pose => {
	const pose = standing();
	gesturePose(gesture, age, still, pose, sit);
	return pose;
};

const MIDDLE = GESTURE_SECONDS / 2;

describe('gestureWeight', () => {
	it('eases in from the avatar’s own pose and back out to it, nothing before or after', () => {
		expect(gestureWeight(0)).toBe(0);
		expect(gestureWeight(-1)).toBe(0);
		expect(gestureWeight(GESTURE_SECONDS)).toBe(0);
		expect(gestureWeight(GESTURE_SECONDS + 1)).toBe(0);
		expect(gestureWeight(MIDDLE)).toBe(1);
		expect(gestureWeight(GESTURE_PEAK)).toBe(1);
		expect(gestureWeight(0.05)).toBeGreaterThan(0);
		expect(gestureWeight(0.05)).toBeLessThan(gestureWeight(0.15));
		expect(gestureWeight(GESTURE_SECONDS - 0.05)).toBeLessThan(
			gestureWeight(GESTURE_SECONDS - 0.2),
		);
	});

	it('never jumps from one frame to the next', () => {
		let last = 0;
		for (let age = 0; age <= GESTURE_SECONDS + 0.1; age += 1 / 60) {
			const now = gestureWeight(age);
			expect(Math.abs(now - last)).toBeLessThan(0.15);
			last = now;
		}
	});
});

describe('gesturePose', () => {
	it('leaves the avatar’s own pose as it is before and after the gesture', () => {
		for (const gesture of GESTURES) {
			expect(posed(gesture, 0)).toEqual(standing());
			expect(posed(gesture, GESTURE_SECONDS)).toEqual(standing());
		}
	});

	it('moves the arms off their rest in its middle, each gesture its own way', () => {
		const shapes = GESTURES.map((gesture) => {
			const { arms, reach } = posed(gesture, MIDDLE, true);
			expect(
				arms.some((arm) => Math.abs(arm - ARM.down) > 0.2),
				gesture,
			).toBe(true);
			return JSON.stringify([arms, reach]);
		});
		expect(new Set(shapes).size).toBe(GESTURES.length);
	});

	it('waves one arm raised high, and cheers with both', () => {
		const wave = posed('wave', MIDDLE, true);
		expect(wave.arms[1]).toBeGreaterThan(ARM.point);
		expect(wave.arms[0]).toBeCloseTo(ARM.down);
		const cheer = posed('cheer', MIDDLE, true);
		expect(Math.min(...cheer.arms)).toBeGreaterThan(ARM.point);
	});

	it('swings to and fro as it plays, and holds still with less motion', () => {
		const arms = (still: boolean) =>
			new Set([0.5, 0.6, 0.7, 0.8].map((age) => posed('wave', age, still).arms[1].toFixed(3)));
		expect(arms(false).size).toBeGreaterThan(1);
		expect(arms(true).size).toBe(1);
	});

	it('lifts a standing avatar as it jumps, never one that sits, nor with less motion', () => {
		const heights = (still: boolean, sit: number) =>
			Math.max(
				...Array.from({ length: 60 }, (_, i) => posed('cheer', 0.3 + i * 0.03, still, sit).hop),
			);
		expect(heights(false, 0)).toBeGreaterThan(0.1);
		expect(heights(false, 1)).toBe(0);
		expect(heights(true, 0)).toBe(0);
	});

	it('turns from where the avatar faces while it dances, and back', () => {
		const turns = Array.from({ length: 40 }, (_, i) => posed('dance', 0.3 + i * 0.05).facing);
		expect(Math.max(...turns)).toBeGreaterThan(0.1);
		expect(Math.min(...turns)).toBeLessThan(-0.1);
		expect(posed('dance', GESTURE_SECONDS).facing).toBe(0);
	});

	it('bows forward from the feet, deepest halfway, and comes back up', () => {
		const leans = Array.from({ length: 47 }, (_, i) => posed('bow', ((i + 1) * MIDDLE) / 24).lean);
		const deepest = Math.max(...leans);
		expect(deepest).toBeGreaterThan(0.45);
		expect(leans.indexOf(deepest)).toBe(23);
		expect(Math.min(...leans)).toBeGreaterThan(0);
		expect(posed('bow', GESTURE_SECONDS).lean).toBe(0);
		expect(posed('bow', MIDDLE).hop).toBe(0);
	});

	it('holds a bow with less motion', () => {
		const leans = new Set([0.5, 1, 1.5].map((age) => posed('bow', age, true).lean.toFixed(3)));
		expect(leans.size).toBe(1);
		expect(posed('bow', MIDDLE, true).lean).toBeGreaterThan(0.2);
	});

	it('dances the cumbia with both arms up, rocking from side to side', () => {
		const cumbia = posed('cumbia', MIDDLE, true);
		expect(Math.min(...cumbia.arms)).toBeGreaterThan(ARM.point);
		const sways = Array.from({ length: 40 }, (_, i) => posed('cumbia', 0.3 + i * 0.05).sway);
		expect(Math.max(...sways)).toBeGreaterThan(0.1);
		expect(Math.min(...sways)).toBeLessThan(-0.1);
		expect(cumbia.sway).toBe(0);
	});
});

describe('GESTURE_LIFT', () => {
	it('is the highest any gesture lifts a standing avatar', () => {
		let highest = 0;
		for (const gesture of GESTURES) {
			for (let age = 0; age <= GESTURE_SECONDS; age += 1 / 240) {
				highest = Math.max(highest, posed(gesture, age).hop);
			}
		}
		expect(highest).toBeLessThanOrEqual(GESTURE_LIFT);
		expect(highest).toBeGreaterThan(GESTURE_LIFT - 0.01);
	});
});

describe('gestureBody', () => {
	it('is how the gesture lifts, leans and sways a standing avatar', () => {
		for (const gesture of GESTURES) {
			for (const age of [0, 0.1, 0.5, GESTURE_PEAK, 2, GESTURE_SECONDS]) {
				for (const still of [false, true]) {
					const { hop, lean, sway } = posed(gesture, age, still);
					expect(gestureBody(gesture, age, still)).toEqual({ hop, lean, sway });
				}
			}
		}
	});

	it('moves the body of some gestures, and leaves it alone before and after', () => {
		expect(gestureBody('cheer', 0.3, false).hop).toBeGreaterThan(0.1);
		expect(Math.abs(gestureBody('wave', 0.5, false).sway)).toBeGreaterThan(0.05);
		expect(gestureBody('bow', GESTURE_PEAK, true).lean).toBeGreaterThan(0.2);
		for (const gesture of GESTURES) {
			expect(gestureBody(gesture, 0, false)).toEqual({ hop: 0, lean: 0, sway: 0 });
			expect(gestureBody(gesture, GESTURE_SECONDS, false)).toEqual({ hop: 0, lean: 0, sway: 0 });
		}
	});
});

describe('the gestures', () => {
	it('each make a face of the avatars’ own', () => {
		for (const gesture of GESTURES) expect(MOODS).toContain(gestureMood(gesture));
	});

	it('are known by their names alone', () => {
		expect(GESTURES.every(isGesture)).toBe(true);
		expect(isGesture('moonwalk')).toBe(false);
		expect(isGesture('constructor')).toBe(false);
	});
});
