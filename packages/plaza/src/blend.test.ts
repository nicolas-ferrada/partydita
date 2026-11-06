import { describe, expect, it } from 'vitest';
import { blendAt, facing, stepAngle, stepBlend, wrapAngle, type Blend } from './blend';

const DT = 1 / 60;
const RATE = 12;

/** Steps a blend frame by frame and returns its value after each frame. */
function run(b: Blend, frames: number, step = stepBlend, dt = DT): number[] {
	const values: number[] = [];
	for (let i = 0; i < frames; i++) {
		step(b, RATE, dt);
		values.push(b.value);
	}
	return values;
}

const changes = (values: readonly number[], from: number): number[] =>
	values.map((value, i) => value - (i === 0 ? from : (values[i - 1] ?? value)));

describe('wrapAngle', () => {
	it('keeps an angle in [-π, π)', () => {
		expect(wrapAngle(0)).toBe(0);
		expect(wrapAngle(Math.PI)).toBeCloseTo(-Math.PI);
		expect(wrapAngle(3 * Math.PI)).toBeCloseTo(-Math.PI);
		expect(wrapAngle(-Math.PI / 2)).toBeCloseTo(-Math.PI / 2);
		expect(wrapAngle(2 * Math.PI + 0.5)).toBeCloseTo(0.5);
	});
});

describe('stepBlend', () => {
	it('reaches its goal from rest without overshooting', () => {
		const b = blendAt(0);
		b.goal = 2;
		const values = run(b, 120);
		for (const value of values) expect(value).toBeLessThanOrEqual(2);
		for (let i = 1; i < values.length; i++)
			expect(values[i]).toBeGreaterThanOrEqual(values[i - 1] ?? 0);
		expect(values.at(-1)).toBeCloseTo(2, 3);
	});

	it('covers 90% of the way in about 3.9 / rate seconds', () => {
		const b = blendAt(0);
		b.goal = 1;
		const frames = Math.round(3.9 / RATE / DT);
		expect(run(b, frames).at(-1)).toBeCloseTo(0.9, 1);
	});

	it('lands in the same place whatever the frame rate', () => {
		const fast = blendAt(0);
		const slow = blendAt(0);
		fast.goal = slow.goal = 1;
		run(fast, 12, stepBlend, 1 / 120);
		run(slow, 3, stepBlend, 1 / 30);
		expect(fast.value).toBeCloseTo(slow.value, 10);
		expect(fast.velocity).toBeCloseTo(slow.velocity, 10);
	});

	it('bends toward a goal changed mid-blend, with no jump in where it is or how fast it goes', () => {
		// An arm on its way up when it's told to go back down.
		const low = 0.45;
		const high = 2.55;
		const span = high - low;
		const b = blendAt(low);
		b.goal = high;
		const rising = run(b, 9);
		const atChange = b.value;
		b.goal = low;
		const falling = run(b, 120);
		const steps = [...changes(rising, low), ...changes(falling, atChange)];
		// No frame moves further than the spring's top speed allows: never a jump.
		for (const step of steps) expect(Math.abs(step)).toBeLessThanOrEqual(RATE * span * DT);
		// Where it was going when the goal changed, it goes on a little before it turns back.
		expect(changes(falling, atChange)[0]).toBeGreaterThan(0);
		// And how fast it moves changes by no more than a frame of the spring's pull.
		for (let i = 1; i < steps.length; i++) {
			const turn = Math.abs((steps[i] ?? 0) - (steps[i - 1] ?? 0));
			expect(turn).toBeLessThanOrEqual(RATE * RATE * span * DT * DT);
		}
		expect(b.value).toBeCloseTo(low, 3);
	});
});

describe('stepAngle', () => {
	it('turns the short way around', () => {
		const b = blendAt(Math.PI - 0.2);
		b.goal = -Math.PI + 0.2;
		const values = run(b, 120, stepAngle);
		// Up through π, not down through 0.
		for (const value of values) expect(value).toBeGreaterThan(Math.PI - 0.21);
		expect(wrapAngle(b.value - b.goal)).toBeCloseTo(0, 3);
	});

	it('never jumps when a new facing is set mid-turn, even across ±π', () => {
		const b = blendAt(0);
		b.goal = 3;
		const first = run(b, 10, stepAngle);
		const atChange = b.value;
		b.goal = -2.5;
		const second = run(b, 120, stepAngle);
		const steps = [...changes(first, 0), ...changes(second, atChange)];
		for (const step of steps) expect(Math.abs(step)).toBeLessThanOrEqual(RATE * Math.PI * DT);
		expect(wrapAngle(b.value - b.goal)).toBeCloseTo(0, 3);
	});
});

describe('facing', () => {
	it('faces +z at 0 and +x at a quarter turn', () => {
		expect(facing(0, 0, 0, 1)).toBeCloseTo(0);
		expect(facing(0, 0, 1, 0)).toBeCloseTo(Math.PI / 2);
		expect(facing(1, 1, 1, 0)).toBeCloseTo(Math.PI);
	});
});
