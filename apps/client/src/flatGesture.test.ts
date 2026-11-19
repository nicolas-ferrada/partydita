import { SCALE } from '@partydita/plaza/body';
import { GESTURE_LIFT, GESTURES, gestureBody } from '@partydita/plaza/gestures';
import { describe, expect, it } from 'vitest';
import { FLAT_HEIGHT } from './CharacterFlat.svelte';
import { flatGestureFrames, flatStand } from './flatGesture';

/** A drawing as tall as one metre in the plaza, so that a lift reads as its share of the height. */
const METRE = 1 / SCALE;

/** Each keyframe's transform, read back: the hop in % of the height, the roll and the squash. */
const read = (frames: Keyframe[]) =>
	frames.map(({ transform }) => {
		const match = /^translateY\((.+)%\) rotate\((.+)rad\) scaleY\((.+)\)$/.exec(String(transform));
		if (!match) throw new Error(`Not a transform: ${String(transform)}`);
		const [hop, roll, squash] = match.slice(1).map(Number);
		return { hop: -(hop ?? 0) / 100 || 0, roll: roll ?? 0, squash: squash ?? 1 };
	});

const REST = 'translateY(0%) rotate(0rad) scaleY(1)';

describe('flatGestureFrames', () => {
	it('starts and ends at rest, so that nothing snaps as it starts or ends', () => {
		for (const gesture of GESTURES) {
			const frames = flatGestureFrames(gesture, false, METRE);
			expect(frames[0]?.transform).toBe(REST);
			expect(frames.at(-1)?.transform).toBe(REST);
		}
	});

	it('moves as the plaza moves the body, a keyframe every thirtieth of a second', () => {
		const frames = read(flatGestureFrames('cheer', false, METRE));
		expect(frames).toHaveLength(2.4 * 30 + 1);
		const [age, frame] = [0.3, frames[9]];
		const body = gestureBody('cheer', age, false);
		expect(frame?.hop).toBeCloseTo(body.hop, 3);
		expect(frame?.roll).toBeCloseTo(-body.sway, 3);
		expect(frame?.squash).toBeCloseTo(Math.cos(body.lean), 3);
	});

	it('hops for a cheer, rolls for a wave, and shortens for a bow', () => {
		const most = (gesture: (typeof GESTURES)[number], of: 'hop' | 'roll' | 'squash') =>
			Math.max(...read(flatGestureFrames(gesture, false, METRE)).map((f) => Math.abs(f[of])));
		expect(most('cheer', 'hop')).toBeGreaterThan(0.2);
		expect(most('wave', 'roll')).toBeGreaterThan(0.05);
		const bow = read(flatGestureFrames('bow', false, METRE));
		expect(Math.min(...bow.map((f) => f.squash))).toBeLessThan(0.9);
	});

	it('moves every gesture', () => {
		for (const gesture of GESTURES) {
			const moved = flatGestureFrames(gesture, false, METRE).filter((f) => f.transform !== REST);
			expect(moved.length, gesture).toBeGreaterThan(30);
		}
	});

	it('lifts a drawing as tall as the plaza is in metres by its share of the height', () => {
		const tall = read(flatGestureFrames('cheer', false, 2 * METRE));
		const short = read(flatGestureFrames('cheer', false, METRE));
		expect(tall[9]?.hop).toBeCloseTo((short[9]?.hop ?? 0) / 2, 3);
	});

	it('holds the shape still with less motion, and never lifts it', () => {
		for (const gesture of GESTURES) {
			const frames = flatGestureFrames(gesture, true, METRE);
			expect(frames).toHaveLength(2);
			expect(frames[0]).toEqual(frames[1]);
			expect(read(frames)[0]?.hop).toBe(0);
		}
		expect(read(flatGestureFrames('bow', true, METRE))[0]?.squash).toBeLessThan(0.98);
	});
});

describe('flatStand', () => {
	it('leaves room over the drawing for the highest a gesture lifts it, and no more', () => {
		for (const height of [METRE, FLAT_HEIGHT]) {
			const stand = flatStand(height);
			expect(stand).toBeGreaterThan(0.5);
			expect(stand).toBeLessThan(1);
			// The room over it, in the plaza's metres, at the drawing's own scale.
			expect(((1 - stand) / stand) * height * SCALE).toBeCloseTo(GESTURE_LIFT, 6);
		}
	});

	it('fits the drawing at its highest lift in its frame', () => {
		const height = FLAT_HEIGHT;
		const stand = flatStand(height);
		const highest = Math.max(...read(flatGestureFrames('cheer', false, height)).map((f) => f.hop));
		// The lift, as a share of the drawing, times the drawing's share of the frame.
		expect(stand + highest * stand).toBeLessThanOrEqual(1 + 1e-4);
	});
});
