import { describe, expect, it } from 'vitest';
import { isWalkingKey, keysDirection } from './keys';

describe('keysDirection', () => {
	it('points each arrow and its letter the same way, by where the key sits', () => {
		expect(keysDirection(['ArrowUp'])).toEqual({ x: 0, y: 1 });
		expect(keysDirection(['KeyW'])).toEqual({ x: 0, y: 1 });
		expect(keysDirection(['ArrowDown'])).toEqual({ x: 0, y: -1 });
		expect(keysDirection(['KeyS'])).toEqual({ x: 0, y: -1 });
		expect(keysDirection(['ArrowLeft'])).toEqual({ x: -1, y: 0 });
		expect(keysDirection(['KeyA'])).toEqual({ x: -1, y: 0 });
		expect(keysDirection(['ArrowRight'])).toEqual({ x: 1, y: 0 });
		expect(keysDirection(['KeyD'])).toEqual({ x: 1, y: 0 });
	});

	it('points a diagonal all the way, no further than a single key', () => {
		const way = keysDirection(['ArrowUp', 'KeyD']);
		expect(way.x).toBeCloseTo(Math.SQRT1_2);
		expect(way.y).toBeCloseTo(Math.SQRT1_2);
	});

	it("doesn't count an arrow and its letter held together twice", () => {
		expect(keysDirection(['ArrowUp', 'KeyW'])).toEqual({ x: 0, y: 1 });
	});

	it('stays still when opposite keys cancel out, or with none held', () => {
		expect(keysDirection(['ArrowLeft', 'ArrowRight'])).toEqual({ x: 0, y: 0 });
		expect(keysDirection([])).toEqual({ x: 0, y: 0 });
	});

	it('ignores every other key', () => {
		expect(keysDirection(['KeyQ', 'Space', 'Enter'])).toEqual({ x: 0, y: 0 });
		expect(isWalkingKey('KeyQ')).toBe(false);
		expect(isWalkingKey('toString')).toBe(false);
		expect(isWalkingKey('KeyA')).toBe(true);
	});
});
