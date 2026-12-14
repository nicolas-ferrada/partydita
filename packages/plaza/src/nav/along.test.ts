import { describe, expect, it } from 'vitest';
import { along, pathLength, pointAlong, routeOf } from './along';
import { createNavGrid } from './grid';

// A box with a wall across its middle but for a gap at its top, so a walk across goes round it.
const grid = createNavGrid(
	{ x0: 0, x1: 10, z0: 0, z1: 10 },
	[{ kind: 'rect', x: 5, z: 4, hx: 0.5, hz: 4 }],
	0.3,
	0.25,
);
const FROM = { x: 2, z: 2 };
const TO = { x: 8, z: 2 };

describe('along', () => {
	it('is where pointAlong has them, and goes the way of the route there', () => {
		const route = routeOf(grid, FROM, TO);
		const length = pathLength(grid, FROM, TO);
		expect(length).toBeGreaterThan(6.5);
		for (let metres = 0; metres < length; metres += 0.25) {
			const { at, way } = along(route, metres);
			expect(at).toEqual(pointAlong(grid, FROM, TO, metres));
			expect(way).not.toBeNull();
			// A little further on is the way it goes.
			const on = along(route, metres + 0.01).at;
			const step = Math.hypot(on.x - at.x, on.z - at.z);
			if (way && step > 0.009) {
				const ahead = ((on.x - at.x) * way.x + (on.z - at.z) * way.z) / Math.hypot(way.x, way.z);
				expect(ahead).toBeGreaterThan(0.009 * 0.99);
			}
		}
	});

	it('ends at its last point, going no way, and stays there', () => {
		const route = routeOf(grid, FROM, TO);
		const length = pathLength(grid, FROM, TO);
		expect(along(route, length)).toEqual({ at: TO, way: null });
		expect(along(route, length + 5)).toEqual({ at: TO, way: null });
		expect(along(route, -1).at).toEqual(FROM);
	});

	it('stays where it sets off when no path gets there', () => {
		const walled = createNavGrid(
			{ x0: 0, x1: 10, z0: 0, z1: 10 },
			[{ kind: 'rect', x: 5, z: 5, hx: 0.5, hz: 5 }],
			0.3,
			0.25,
		);
		expect(along(routeOf(walled, FROM, TO), 3)).toEqual({ at: FROM, way: null });
	});
});
