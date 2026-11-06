import { describe, expect, it } from 'vitest';
import { combine, isStill, STILL } from './screen';

describe('combine', () => {
	it('adds two ways held at once', () => {
		expect(combine({ x: 0.3, y: 0 }, { x: 0, y: 0.4 })).toEqual({ x: 0.3, y: 0.4 });
		expect(combine(STILL, { x: -0.5, y: 0 })).toEqual({ x: -0.5, y: 0 });
	});

	it('goes no further than all the way', () => {
		const both = combine({ x: 1, y: 0 }, { x: 1, y: 0 });
		expect(both).toEqual({ x: 1, y: 0 });
		const across = combine({ x: 1, y: 0 }, { x: 0, y: 1 });
		expect(Math.hypot(across.x, across.y)).toBeCloseTo(1);
	});

	it('is still when the two cancel out', () => {
		expect(isStill(combine({ x: 1, y: 0 }, { x: -1, y: 0 }))).toBe(true);
		expect(isStill({ x: 0, y: 0.01 })).toBe(false);
	});
});
