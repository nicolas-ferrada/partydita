import { describe, expect, it } from 'vitest';
import { BASIN as BASIN_GROUND, createPlazaGrid } from '../nav/walkable';
import { FOUNTAIN } from '../layout';
import { tableOf } from '../tables';
import { alongRoute, headingAlong, routeBack, routeLength } from './route';

const ROUTE = [
	{ x: 0, z: 0 },
	{ x: 3, z: 0 },
	{ x: 3, z: 4 },
];

describe('the way back', () => {
	it('measures a way, and finds where along it a distance is, its end where it is now', () => {
		expect(routeLength(ROUTE)).toBe(7);
		const at = { x: 0, z: 0 };
		alongRoute(ROUTE, 1.5, at);
		expect(at).toEqual({ x: 1.5, z: 0 });
		alongRoute(ROUTE, 5, at);
		expect(at).toEqual({ x: 3, z: 2 });
		// Before its start and past its end, there.
		alongRoute(ROUTE, -1, at);
		expect(at).toEqual({ x: 0, z: 0 });
		alongRoute(ROUTE, 9, at);
		expect(at).toEqual({ x: 3, z: 4 });
		// Its last point where the one it brings back is now.
		alongRoute(ROUTE, 9, at, { x: 3.5, z: 4 });
		expect(at.x).toBeCloseTo(3.5, 9);
		expect(at.z).toBeCloseTo(4, 9);
	});

	it('heads along the way, and round a corner rather than at it', () => {
		expect(headingAlong(ROUTE, 1)).toBeCloseTo(Math.PI / 2, 9);
		expect(headingAlong(ROUTE, 5)).toBeCloseTo(0, 9);
		// At the corner, between the two.
		const corner = headingAlong(ROUTE, 3);
		expect(corner).toBeGreaterThan(0.2);
		expect(corner).toBeLessThan(Math.PI / 2 - 0.2);
	});

	it('goes from the rim out onto free ground, round what stands there, and in to the seat', () => {
		const grid = createPlazaGrid();
		const seat = tableOf('games').seats[4] ?? { x: 0, z: 0 };
		const rim = { x: FOUNTAIN.x - 1.575, z: FOUNTAIN.z };
		const route = routeBack(grid, rim, seat);
		expect(route[0]).toEqual(rim);
		expect(route.at(-1)).toEqual({ x: seat.x, z: seat.z });
		// Off the rim, it steps out of the fountain's ground first.
		const out = route[1] ?? rim;
		expect(grid.isFree(out.x, out.z)).toBe(true);
		expect(BASIN_GROUND.kind).toBe('circle');
		expect(Math.hypot(out.x - FOUNTAIN.x, out.z - FOUNTAIN.z)).toBeGreaterThan(1.71);
		// Every straight stretch between its free points keeps to free ground.
		for (let i = 2; i < route.length - 1; i++) {
			const a = route[i - 1];
			const b = route[i];
			if (a && b) expect(grid.lineFree(a, b)).toBe(true);
		}
		// Nowhere to go: none.
		expect(routeBack({ ...grid, findPath: () => [] }, rim, seat)).toEqual([]);
	});
});
