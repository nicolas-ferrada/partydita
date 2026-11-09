import { describe, expect, it } from 'vitest';
import {
	FOUNTAIN,
	IMPOSTOR,
	LAWN_HEIGHT,
	PROPS,
	STAGE,
	TRIVIA,
	TUTTI,
	TWENTY_ONE,
} from '../layout';
import { pathLength } from './along';
import { BOUNDS, createPlazaGrid, groundHeight, OBSTACLES } from './walkable';

describe("the plaza's walkable ground", () => {
	const grid = createPlazaGrid();

	it('keeps avatars off the fountain, the tables and the stage', () => {
		for (const spot of [FOUNTAIN, IMPOSTOR, TUTTI, TRIVIA, TWENTY_ONE])
			expect(grid.isFree(spot.x, spot.z)).toBe(false);
		expect(grid.isFree(STAGE.cx, STAGE.zf + 0.2)).toBe(false);
	});

	it('keeps avatars off every prop standing on the paving', () => {
		for (const prop of PROPS) {
			const inside =
				prop.at.x > BOUNDS.x0 &&
				prop.at.x < BOUNDS.x1 &&
				prop.at.z > BOUNDS.z0 &&
				prop.at.z < BOUNDS.z1;
			if (inside) expect(grid.isFree(prop.at.x, prop.at.z), prop.kind).toBe(false);
		}
		expect(OBSTACLES.length).toBeGreaterThan(PROPS.length);
	});

	it('leaves the open paving free: in front of the fountain and around it', () => {
		expect(grid.isFree(FOUNTAIN.x, 2.9)).toBe(true);
		expect(grid.isFree(FOUNTAIN.x, -2.65)).toBe(true);
		expect(grid.isFree(6, 0)).toBe(true);
	});

	it('connects the whole plaza: from the front, every table can be walked up to', () => {
		const from = { x: FOUNTAIN.x, z: 2.9 };
		for (const table of [IMPOSTOR, TUTTI, TRIVIA, TWENTY_ONE]) {
			const goal = grid.nearestFree(table.x, table.z + 1.8);
			expect(grid.findPath(from, goal).length).toBeGreaterThan(0);
		}
		expect(grid.findPath(from, grid.nearestFree(STAGE.cx, STAGE.zf + 1)).length).toBeGreaterThan(0);
	});

	it('keeps the walk around the fountain open, past the tables and their benches', () => {
		// A step out from the basin, in front of it, to its right, behind it and to its left.
		const out = 2.45;
		const around = [90, 0, -90, 180].map((deg) => ({
			x: FOUNTAIN.x + out * Math.cos((deg * Math.PI) / 180),
			z: FOUNTAIN.z + out * Math.sin((deg * Math.PI) / 180),
		}));
		const quarter = (out * Math.PI) / 2;
		for (const [i, from] of around.entries()) {
			const to = around[(i + 1) % around.length] ?? from;
			expect(grid.isFree(from.x, from.z), `side ${i}`).toBe(true);
			// From each side to the next, hardly further than round the basin.
			const length = pathLength(grid, from, to);
			expect(length, `side ${i}`).toBeGreaterThan(0);
			expect(length, `side ${i}`).toBeLessThan(1.25 * quarter);
		}
	});
});

describe('groundHeight', () => {
	it('is the paving in the plaza and a lawn on the lawns, rounded corners and all', () => {
		expect(groundHeight(0, 0)).toBe(0);
		expect(groundHeight(-8, 7.5)).toBe(LAWN_HEIGHT);
		expect(groundHeight(11.3, 0)).toBe(LAWN_HEIGHT);
		// The lawn's corner at (-3.6, 7.1) is rounded off.
		expect(groundHeight(-3.65, 7.15)).toBe(0);
		expect(groundHeight(-4.3, 7.6)).toBe(LAWN_HEIGHT);
	});
});
