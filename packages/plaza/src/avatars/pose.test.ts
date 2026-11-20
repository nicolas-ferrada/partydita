import { describe, expect, it } from 'vitest';
import { blendAt } from '../blend';
import { NO_CUE, type AvatarView } from './crowd';
import { PLAYER } from './design';
import { eyesAt, poseAt, restPose } from './pose';

/** An avatar standing at the origin, or walking at `speed` of its 1 m/s. */
function standing(speed = 0): AvatarView {
	return {
		id: 0,
		design: PLAYER,
		wanders: false,
		stays: false,
		strolls: false,
		rank: 0,
		anchor: { x: 0, z: 0 },
		target: null,
		cruise: 1,
		cadence: 9,
		pace: 1,
		x: 0,
		z: 0,
		height: blendAt(0),
		facing: blendAt(0),
		arms: [blendAt(0.45), blendAt(0.45)],
		reach: [blendAt(0), blendAt(0)],
		lean: blendAt(0),
		sit: blendAt(0),
		speed: blendAt(speed),
		steer: null,
		drift: [blendAt(0), blendAt(0)],
		stride: 0.7,
		path: [],
		pending: null,
		seat: null,
		onArrive: null,
		idle: 0,
		stuck: 0,
		lastX: 0,
		lastZ: 0,
		blinked: -1,
		nextBlink: 5,
		phase: 0,
		cue: NO_CUE,
		turned: null,
	};
}

/** The widest a pose's channel swings over ten seconds. */
function swing(
	idle: number,
	read: (pose: ReturnType<typeof restPose>) => number,
	speed = 0,
): number {
	const avatar = standing(speed);
	const pose = restPose();
	let low = Infinity;
	let high = -Infinity;
	for (let t = 0; t < 10; t += 1 / 30) {
		poseAt(avatar, t, idle, pose);
		low = Math.min(low, read(pose));
		high = Math.max(high, read(pose));
	}
	return high - low;
}

describe('eyesAt', () => {
	it('keeps the eyes open outside a blink', () => {
		expect(eyesAt(-0.1)).toBe(1);
		expect(eyesAt(0.5)).toBe(1);
	});

	it('shuts them half way through a blink, and opens them again smoothly', () => {
		const ages = Array.from({ length: 30 }, (_, i) => i * 0.005);
		const values = ages.map(eyesAt);
		expect(Math.min(...values)).toBeLessThan(0.2);
		for (let i = 1; i < values.length; i++)
			expect(Math.abs((values[i] ?? 1) - (values[i - 1] ?? 1))).toBeLessThan(0.1);
	});
});

describe('poseAt', () => {
	it('breathes and sways while it stands', () => {
		expect(swing(1, (p) => p.breath)).toBeGreaterThan(1.5);
		expect(swing(1, (p) => p.sway)).toBeGreaterThan(0.05);
	});

	it('sways less when the player asked for less motion', () => {
		expect(swing(0.35, (p) => p.breath)).toBeLessThan(swing(1, (p) => p.breath) / 2);
		expect(swing(0.35, (p) => p.sway)).toBeLessThan(swing(1, (p) => p.sway) / 2);
	});

	it('walks instead of idling at full pace', () => {
		const avatar = standing(1);
		const pose = restPose();
		poseAt(avatar, 3, 1, pose);
		expect(pose.breath).toBe(0);
		expect(pose.sway).toBe(0);
		expect(pose.hop).toBeGreaterThan(0);
		expect(pose.feet[0]).toBeCloseTo(-pose.feet[1]);
	});
});
