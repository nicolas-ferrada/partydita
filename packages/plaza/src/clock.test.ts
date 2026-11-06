import { describe, expect, it } from 'vitest';
import { createClock, FIRST_STEP, MAX_STEP } from './clock';

describe('createClock', () => {
	it('takes a first step of one sixtieth of a second', () => {
		expect(createClock().tick(5000)).toEqual({ dt: FIRST_STEP, time: FIRST_STEP });
	});

	it('moves forward by the time between frames', () => {
		const clock = createClock();
		clock.tick(1000);
		const { dt, time } = clock.tick(1020);
		expect(dt).toBeCloseTo(0.02);
		expect(time).toBeCloseTo(FIRST_STEP + 0.02);
	});

	it('plays a stall as one short step, never a jump', () => {
		const clock = createClock();
		clock.tick(1000);
		expect(clock.tick(4000).dt).toBe(MAX_STEP);
	});

	it('never moves backward', () => {
		const clock = createClock();
		clock.tick(1000);
		expect(clock.tick(900).dt).toBe(0);
	});

	it('goes on from where it was after a pause, without counting the pause', () => {
		const clock = createClock();
		clock.tick(1000);
		const before = clock.tick(1016).time;
		clock.pause();
		const after = clock.tick(60_000);
		expect(after.dt).toBe(FIRST_STEP);
		expect(after.time).toBeCloseTo(before + FIRST_STEP);
	});
});
