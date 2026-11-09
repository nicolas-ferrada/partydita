import { describe, expect, it } from 'vitest';
import { FOUNTAIN, LAWN_HEIGHT, onArm, onTable, PROPS, STAGE, TABLE } from '../layout';
import { distanceTo } from '../reach';
import { TABLES } from '../tables';
import { pathLength } from './along';
import { BOUNDS, CLEARANCE, createPlazaGrid, groundHeight, OBSTACLES } from './walkable';

describe("the plaza's walkable ground", () => {
	const grid = createPlazaGrid();

	it('keeps avatars off the fountain, the table and the stage', () => {
		expect(grid.isFree(FOUNTAIN.x, FOUNTAIN.z)).toBe(false);
		for (const round of [-TABLE.sweep, -60, -20, 0, 20, 60, TABLE.sweep]) {
			const { x, z } = onTable({ round, out: 0 });
			expect(grid.isFree(x, z), `${round}°`).toBe(false);
		}
		for (const side of [-1, 1] as const)
			for (const along of [0.1, TABLE.arm / 2, TABLE.arm - 0.05]) {
				const { x, z } = onArm(side, along);
				expect(grid.isFree(x, z), `arm ${side}, ${along} m`).toBe(false);
			}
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

	it('leaves no walkable ground inside anything standing on the paving, nor on the table', () => {
		const blockers = TABLES.flatMap((table) => table.blockers);
		const inside: string[] = [];
		for (let x = BOUNDS.x0; x <= BOUNDS.x1; x += 0.05)
			for (let z = BOUNDS.z0; z <= BOUNDS.z1; z += 0.05) {
				if (!grid.isFree(x, z)) continue;
				const onObstacle = OBSTACLES.some((o) => distanceTo(o, x, z) === 0);
				const onTable = blockers.some(({ x: bx, z: bz, hx, hz, turn = 0 }) => {
					const lx = (x - bx) * Math.cos(turn) - (z - bz) * Math.sin(turn);
					const lz = (x - bx) * Math.sin(turn) + (z - bz) * Math.cos(turn);
					return Math.abs(lx) < hx && Math.abs(lz) < hz;
				});
				if (onObstacle || onTable) inside.push(`${x.toFixed(2)}, ${z.toFixed(2)}`);
			}
		expect(inside).toEqual([]);
	});

	it('leaves the open paving free: before the table, within it, behind it, round the fountain', () => {
		expect(grid.isFree(TABLE.centre.x, 3)).toBe(true);
		// Between its arms, within its curve.
		expect(grid.isFree(TABLE.centre.x, TABLE.centre.z)).toBe(true);
		expect(grid.isFree(TABLE.centre.x, TABLE.centre.z - 1.2)).toBe(true);
		expect(grid.isFree(TABLE.centre.x, 8)).toBe(true);
		expect(grid.isFree(TABLE.centre.x, -3.5)).toBe(true);
		expect(grid.isFree(FOUNTAIN.x, FOUNTAIN.z - 2.3)).toBe(true);
		expect(grid.isFree(FOUNTAIN.x, FOUNTAIN.z + 2.3)).toBe(true);
	});

	it('connects the whole plaza: from the front, the stage, the fountain and both corners', () => {
		const from = { x: TABLE.centre.x, z: 3 };
		for (const to of [
			{ x: STAGE.cx, z: STAGE.zf + 1 },
			{ x: FOUNTAIN.x + 2.3, z: FOUNTAIN.z },
			{ x: BOUNDS.x0 + 0.5, z: BOUNDS.z0 + 0.5 },
			{ x: BOUNDS.x1 - 2, z: BOUNDS.z0 + 2.5 },
		])
			expect(grid.findPath(from, grid.nearestFree(to.x, to.z)).length).toBeGreaterThan(0);
	});

	it('keeps the walk round the table open: from before it to behind it, round an arm', () => {
		// Before the middle of its open side, and behind the middle of its row of seats.
		const before = { x: TABLE.centre.x, z: 2.5 };
		const behind = grid.nearestFree(TABLE.centre.x, onTable({ round: 0, out: 2.2 }).z);
		const length = pathLength(grid, before, behind);
		// Round an arm's end, along it and a quarter of the way round its curve, a step out from its
		// edge, and on to behind it: half the way round it, and hardly more.
		const hug = TABLE.radius + TABLE.half + CLEARANCE + 0.3;
		const corner = { x: TABLE.centre.x + hug, z: TABLE.centre.z + TABLE.arm + CLEARANCE };
		const round =
			Math.hypot(corner.x - before.x, corner.z - before.z) +
			(corner.z - TABLE.centre.z) +
			(Math.PI / 2) * hug +
			Math.abs(behind.z - (TABLE.centre.z - hug));
		expect(length).toBeGreaterThan(0);
		expect(length).toBeLessThan(round);
	});

	it('keeps the walk across the plaza open, before the table and behind it', () => {
		for (const z of [3, -3.5]) {
			const from = grid.nearestFree(BOUNDS.x0 + 0.5, z);
			const to = grid.nearestFree(STAGE.x0 - 0.5, z);
			const straight = Math.hypot(to.x - from.x, to.z - from.z);
			expect(pathLength(grid, from, to), `z ${z}`).toBeLessThan(1.15 * straight);
		}
		// Past the fountain, before the stage.
		const from = grid.nearestFree(BOUNDS.x0 + 0.5, 0.3);
		const to = grid.nearestFree(BOUNDS.x1 - 0.5, 0.3);
		expect(pathLength(grid, from, to)).toBeLessThan(1.3 * (to.x - from.x));
	});
});

describe('groundHeight', () => {
	it('is the paving in the plaza and a lawn on the lawns, rounded corners and all', () => {
		expect(groundHeight(0, 0)).toBe(0);
		expect(groundHeight(-8, 9.5)).toBe(LAWN_HEIGHT);
		expect(groundHeight(11.3, 0)).toBe(LAWN_HEIGHT);
		// The lawn's corner at (-3.6, 9.1) is rounded off.
		expect(groundHeight(-3.65, 9.15)).toBe(0);
		expect(groundHeight(-4.3, 9.6)).toBe(LAWN_HEIGHT);
	});
});
