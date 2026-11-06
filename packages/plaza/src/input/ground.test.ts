import { describe, expect, it } from 'vitest';
import { groundDirection } from './ground';

describe('groundDirection', () => {
	it('walks away from a camera looking along -z when pushed up, and to +x when pushed right', () => {
		const forward = { x: 0, z: -1 };
		const up = groundDirection({ x: 0, y: 1 }, forward);
		expect(up.x).toBeCloseTo(0);
		expect(up.z).toBeCloseTo(-1);
		const right = groundDirection({ x: 1, y: 0 }, forward);
		expect(right.x).toBeCloseTo(1);
		expect(right.z).toBeCloseTo(0);
		const down = groundDirection({ x: 0, y: -1 }, forward);
		expect(down.z).toBeCloseTo(1);
	});

	it('turns with the camera: looking along +x, right is +z', () => {
		const right = groundDirection({ x: 1, y: 0 }, { x: 3, z: 0 });
		expect(right.x).toBeCloseTo(0);
		expect(right.z).toBeCloseTo(1);
	});

	it('keeps the length of the way on screen, whatever the camera', () => {
		const way = groundDirection({ x: 0.3, y: -0.4 }, { x: 0.2, z: -0.9 });
		expect(Math.hypot(way.x, way.z)).toBeCloseTo(0.5);
	});

	it('stays still for a camera looking straight down', () => {
		expect(groundDirection({ x: 1, y: 0 }, { x: 0, z: 0 })).toEqual({ x: 0, z: 0 });
	});
});
