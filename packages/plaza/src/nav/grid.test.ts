import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import { createNavGrid, type Bounds, type NavGrid, type Obstacle, type Point } from './grid';

const BOX: Bounds = { x0: 0, x1: 10, z0: 0, z1: 10 };
const CELL = 0.5;

/** Every point along the path from `from`, a centimetre apart. */
function samples(from: Point, path: readonly Point[]): Point[] {
	const out: Point[] = [];
	let a = from;
	for (const b of path) {
		const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.01));
		for (let k = 0; k <= n; k++)
			out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n });
		a = b;
	}
	return out;
}

const length = (from: Point, path: readonly Point[]): number => {
	let total = 0;
	let a = from;
	for (const b of path) {
		total += Math.hypot(b.x - a.x, b.z - a.z);
		a = b;
	}
	return total;
};

function expectWalkable(grid: NavGrid, from: Point, path: readonly Point[]): void {
	for (const p of samples(from, path)) expect(grid.isFree(p.x, p.z), `${p.x}, ${p.z}`).toBe(true);
}

describe('createNavGrid', () => {
	it('blocks the cells an obstacle covers, grown by the clearance, and nothing else', () => {
		const grid = createNavGrid(BOX, [{ kind: 'circle', x: 5, z: 5, r: 1 }], 0.5, CELL);
		expect(grid.isFree(5, 5)).toBe(false);
		expect(grid.isFree(6.2, 5.2)).toBe(false);
		expect(grid.isFree(7.3, 5.2)).toBe(true);
		expect(grid.isFree(1, 1)).toBe(true);
	});

	it('blocks a curved band of ground, round at its ends, grown by the clearance', () => {
		// A quarter of a ring 4 m round (5, 1), on its +z side, 1 m wide, from 45° to 135°.
		const curve: Obstacle = { kind: 'arc', x: 5, z: 1, r: 4, half: 0.5, middle: 90, sweep: 45 };
		const grid = createNavGrid(BOX, [curve], 0.25, 0.05);
		// Along its middle, and across it, up to the clearance.
		expect(grid.isFree(5.025, 5.025)).toBe(false);
		expect(grid.isFree(5.025, 5.675)).toBe(false);
		expect(grid.isFree(5.025, 5.875)).toBe(true);
		expect(grid.isFree(5.025, 4.325)).toBe(false);
		expect(grid.isFree(5.025, 4.125)).toBe(true);
		// Its hollow, and past its ends, which are round.
		expect(grid.isFree(5.025, 2.025)).toBe(true);
		const end = { x: 5 + 4 * Math.cos(Math.PI / 4), z: 1 + 4 * Math.sin(Math.PI / 4) };
		expect(grid.isFree(end.x + 0.45, end.z - 0.45)).toBe(false);
		expect(grid.isFree(end.x + 0.65, end.z - 0.65)).toBe(true);
	});

	it('blocks what any part of a union covers, grown by the clearance, and nothing between them', () => {
		// A horseshoe: a half ring 3 m round (5, 4), on its -z side, and two arms on toward +z.
		const shoe: Obstacle = {
			kind: 'union',
			parts: [
				{ kind: 'arc', x: 5, z: 4, r: 3, half: 0.5, middle: 270, sweep: 90 },
				{ kind: 'rect', x: 2, z: 5, hx: 0.5, hz: 1 },
				{ kind: 'rect', x: 8, z: 5, hx: 0.5, hz: 1 },
			],
		};
		const grid = createNavGrid(BOX, [shoe], 0.25, 0.05);
		// Its curve, its arms to their ends, and up to the clearance past them.
		expect(grid.isFree(5.025, 1.025)).toBe(false);
		expect(grid.isFree(2.025, 5.925)).toBe(false);
		expect(grid.isFree(8.025, 6.175)).toBe(false);
		expect(grid.isFree(8.025, 6.325)).toBe(true);
		expect(grid.isFree(8.725, 5.025)).toBe(false);
		expect(grid.isFree(8.825, 5.025)).toBe(true);
		// Its hollow between the arms.
		expect(grid.isFree(5.025, 5.025)).toBe(true);
		expect(grid.isFree(3.025, 5.025)).toBe(true);
	});

	it("rounds a box's clearance at its corners, as a circle's", () => {
		const box: Obstacle = { kind: 'rect', x: 5, z: 5, hx: 1, hz: 0.5 };
		const grid = createNavGrid(BOX, [box], 0.5, 0.05);
		// Along its sides, up to the clearance.
		expect(grid.isFree(6.425, 5.025)).toBe(false);
		expect(grid.isFree(6.575, 5.025)).toBe(true);
		expect(grid.isFree(5.025, 5.925)).toBe(false);
		expect(grid.isFree(5.025, 6.075)).toBe(true);
		// Past a corner, within the clearance of the corner itself, and beyond it, where a square
		// corner would still reach.
		expect(grid.isFree(6.275, 5.775)).toBe(false);
		expect(grid.isFree(6.425, 5.925)).toBe(true);
	});

	it('keeps the cell under each of its open spots free, however near an obstacle, and no other', () => {
		const post: Obstacle = { kind: 'circle', x: 5, z: 5, r: 1 };
		// Within the clearance, on a cell whose middle is nearer the post still.
		const seat = { x: 6.45, z: 5.1 };
		const shut = createNavGrid(BOX, [post], 0.5, CELL);
		expect(shut.isFree(seat.x, seat.z)).toBe(false);
		const open = createNavGrid(BOX, [post], 0.5, CELL, [seat]);
		expect(open.isFree(seat.x, seat.z)).toBe(true);
		expect(open.isFree(6.45, 4.9)).toBe(false);
		expect(open.findPath({ x: 9, z: 9 }, seat).at(-1)).toEqual(seat);
	});

	it('takes nothing outside its bounds as free', () => {
		const grid = createNavGrid(BOX, [], 0, CELL);
		expect(grid.isFree(-0.1, 5)).toBe(false);
		expect(grid.isFree(5, 10.1)).toBe(false);
		expect(grid.isFree(9.9, 9.9)).toBe(true);
	});
});

describe('findPath', () => {
	const wall: Obstacle = { kind: 'rect', x: 5, z: 4, hx: 0.5, hz: 4 };

	it('goes straight when nothing is in the way', () => {
		const grid = createNavGrid(BOX, [wall], 0, CELL);
		expect(grid.findPath({ x: 1, z: 9 }, { x: 9, z: 9 })).toEqual([{ x: 9, z: 9 }]);
	});

	it('goes around an obstacle, ends where it was asked to, and never crosses a blocked cell', () => {
		const grid = createNavGrid(BOX, [wall], 0.3, CELL);
		const from = { x: 2, z: 2 };
		const to = { x: 8, z: 2 };
		const path = grid.findPath(from, to);
		expect(path.length).toBeGreaterThan(1);
		expect(path.at(-1)).toEqual(to);
		expectWalkable(grid, from, path);
		// Around the wall's free end, and not much further than the shortest way: over its grown
		// top corners, at (4.2, 8.3) and (5.8, 8.3).
		expect(length(from, path)).toBeLessThan(1.15 * (2 * Math.hypot(2.2, 6.3) + 1.6));
	});

	it('never crosses a blocked cell, between random points among many obstacles', () => {
		const random = createRandom(42);
		const obstacles: Obstacle[] = Array.from({ length: 12 }, () =>
			random() < 0.5
				? { kind: 'circle', x: random() * 10, z: random() * 10, r: 0.3 + random() * 0.8 }
				: {
						kind: 'rect',
						x: random() * 10,
						z: random() * 10,
						hx: 0.2 + random(),
						hz: 0.2 + random(),
					},
		);
		const grid = createNavGrid(BOX, obstacles, 0.3, CELL);
		const free = (): Point => grid.nearestFree(random() * 10, random() * 10);
		let found = 0;
		for (let i = 0; i < 200; i++) {
			const from = free();
			const to = free();
			const path = grid.findPath(from, to);
			if (path.length === 0) continue;
			found++;
			expect(path.at(-1)).toEqual(to);
			expectWalkable(grid, from, path);
		}
		expect(found).toBeGreaterThan(150);
	});

	it('refuses to cut between two blocked cells that only touch at a corner', () => {
		// Two cells blocked diagonally: (4, 4) and (5, 5) in cell units of 1.
		const grid = createNavGrid(
			BOX,
			[
				{ kind: 'rect', x: 4.5, z: 4.5, hx: 0.4, hz: 0.4 },
				{ kind: 'rect', x: 5.5, z: 5.5, hx: 0.4, hz: 0.4 },
			],
			0,
			1,
		);
		// A straight line through the corner they share isn't free.
		expect(grid.lineFree({ x: 4.5, z: 5.5 }, { x: 5.5, z: 4.5 })).toBe(false);
		expect(grid.lineFree({ x: 3.5, z: 6.5 }, { x: 6.5, z: 3.5 })).toBe(false);
		// The path goes around one of them instead.
		const from = { x: 4.5, z: 5.5 };
		const path = grid.findPath(from, { x: 5.5, z: 4.5 });
		expect(path.length).toBeGreaterThan(1);
		expectWalkable(grid, from, path);
		for (const p of samples(from, path)) {
			const nearCorner = Math.abs(p.x - 5) < 0.05 && Math.abs(p.z - 5) < 0.05;
			expect(nearCorner).toBe(false);
		}
	});

	it('gives no path to a goal no path reaches', () => {
		// A closed box of walls around (8, 8).
		const walls: Obstacle[] = [
			{ kind: 'rect', x: 8, z: 6.5, hx: 2.1, hz: 0.4 },
			{ kind: 'rect', x: 6.5, z: 8.5, hx: 0.4, hz: 2.1 },
		];
		const grid = createNavGrid(BOX, walls, 0, CELL);
		expect(grid.isFree(8.5, 8.5)).toBe(true);
		expect(grid.findPath({ x: 2, z: 2 }, { x: 8.5, z: 8.5 })).toEqual([]);
	});

	it('gives no path to a blocked goal', () => {
		const grid = createNavGrid(BOX, [wall], 0, CELL);
		expect(grid.findPath({ x: 2, z: 2 }, { x: 5, z: 2 })).toEqual([]);
	});
});

describe('nearestFree', () => {
	const grid = createNavGrid(BOX, [{ kind: 'circle', x: 5, z: 5, r: 1.2 }], 0.3, CELL);

	it('keeps a free point as it is', () => {
		expect(grid.nearestFree(2, 3)).toEqual({ x: 2, z: 3 });
	});

	it('moves a blocked point to the nearest free cell, just outside the obstacle', () => {
		const p = grid.nearestFree(5.9, 5);
		expect(grid.isFree(p.x, p.z)).toBe(true);
		expect(p.x).toBeGreaterThan(5);
		expect(Math.hypot(p.x - 5, p.z - 5)).toBeLessThan(1.2 + 0.3 + CELL * Math.SQRT2);
	});

	it('brings a point outside the bounds back in', () => {
		const p = grid.nearestFree(-3, 12);
		expect(grid.isFree(p.x, p.z)).toBe(true);
		expect(p).toEqual({ x: 0, z: 10 });
	});
});

describe('setExtra', () => {
	const own: Obstacle = { kind: 'circle', x: 2, z: 2, r: 1 };
	const tree: Obstacle = { kind: 'circle', x: 7, z: 7, r: 1 };

	it('blocks the extra ground too, grown by the clearance, and paths go round it', () => {
		const grid = createNavGrid(BOX, [own], 0.5, CELL);
		expect(grid.isFree(7, 7)).toBe(true);
		grid.setExtra([tree]);
		expect(grid.isFree(7, 7)).toBe(false);
		expect(grid.isFree(8.2, 7.2)).toBe(false);
		expect(grid.isFree(2, 2)).toBe(false);
		const from = { x: 7, z: 4 };
		const path = grid.findPath(from, { x: 7, z: 9.5 });
		expect(path.length).toBeGreaterThan(1);
		expectWalkable(grid, from, path);
	});

	it('puts the grid back as it was built, with none or with others in its place', () => {
		const grid = createNavGrid(BOX, [own], 0.5, CELL);
		const before = Array.from({ length: 400 }, (_, k) => grid.isFree((k % 20) / 2, k / 40));
		grid.setExtra([tree]);
		grid.setExtra([{ kind: 'circle', x: 2, z: 8, r: 0.5 }]);
		expect(grid.isFree(7, 7)).toBe(true);
		expect(grid.isFree(2, 8)).toBe(false);
		grid.setExtra([]);
		const after = Array.from({ length: 400 }, (_, k) => grid.isFree((k % 20) / 2, k / 40));
		expect(after).toEqual(before);
	});

	it('keeps the open spots free', () => {
		const seat = { x: 7.25, z: 7.25 };
		const grid = createNavGrid(BOX, [], 0.5, CELL, [seat]);
		grid.setExtra([tree]);
		expect(grid.isFree(seat.x, seat.z)).toBe(true);
		expect(grid.isFree(6.75, 6.75)).toBe(false);
	});
});

describe('strolling', () => {
	// A row of three seats across the box, a metre apart, each a body's width round.
	const seats = [3, 4, 5].map((x) => ({ x, z: 5 }));
	const bodies: Obstacle[] = seats.map(({ x, z }) => ({ kind: 'circle', x, z, r: 0.4 }));
	const CLEAR = 0.4;
	const FINE = 0.1;
	const build = () => createNavGrid(BOX, [], CLEAR, FINE, seats, bodies);
	/** How near `path` from `from` comes to any of the seats. */
	const nearest = (from: Point, path: readonly Point[]): number =>
		Math.min(
			...samples(from, path).flatMap((p) => seats.map((s) => Math.hypot(p.x - s.x, p.z - s.z))),
		);

	it('keeps whoever strolls off what it keeps off, grown by the clearance, and nobody else', () => {
		const grid = build();
		for (const { x, z } of seats) {
			expect(grid.isFree(x, z)).toBe(true);
			expect(grid.strolling.isFree(x, z)).toBe(false);
			expect(grid.strolling.isFree(x, z - 0.75)).toBe(false);
			expect(grid.strolling.isFree(x, z - 0.9)).toBe(true);
		}
		expect(grid.isFree(4, 4.25)).toBe(true);
		expect(grid.strolling.isFree(4, 4.25)).toBe(false);
	});

	it('walks across the seats, and strolls around them, the way going round the row', () => {
		const grid = build();
		const from = { x: 4, z: 3 };
		const to = { x: 4, z: 7 };
		expect(grid.findPath(from, to)).toEqual([to]);
		const path = grid.strolling.findPath(from, to);
		expect(path.at(-1)).toEqual(to);
		expectWalkable(grid.strolling, from, path);
		expect(nearest(from, path)).toBeGreaterThan(0.4 + CLEAR - (FINE * Math.SQRT2) / 2);
		// Round the end of the row: no squeezing between two seats.
		expect(length(from, path)).toBeGreaterThan(2 * Math.hypot(1.8, 2));
	});

	it('gives a stroll no path onto a seat, and its nearest free point clear of it', () => {
		const grid = build();
		expect(grid.strolling.findPath({ x: 4, z: 3 }, seats[1] ?? { x: 4, z: 5 })).toEqual([]);
		const p = grid.strolling.nearestFree(4, 5);
		expect(grid.strolling.isFree(p.x, p.z)).toBe(true);
		expect(Math.hypot(p.x - 4, p.z - 5)).toBeGreaterThan(0.4 + CLEAR - (FINE * Math.SQRT2) / 2);
	});

	it('shares the grid’s cells: the extra ground blocks both, and the seats stay walkable', () => {
		const grid = build();
		expect(grid.strolling.strolling).toBe(grid.strolling);
		grid.setExtra([{ kind: 'circle', x: 7, z: 7, r: 1 }]);
		expect(grid.isFree(7, 7)).toBe(false);
		expect(grid.strolling.isFree(7, 7)).toBe(false);
		grid.strolling.setExtra([{ kind: 'circle', x: 4, z: 5, r: 1 }]);
		expect(grid.isFree(7, 7)).toBe(true);
		expect(grid.isFree(4, 5)).toBe(true);
		expect(grid.isFree(4.7, 5.6)).toBe(false);
		expect(grid.strolling.isFree(4, 5)).toBe(false);
		grid.setExtra([]);
		expect(grid.isFree(4.7, 5.6)).toBe(true);
		expect(grid.strolling.isFree(4.7, 5.6)).toBe(false);
	});
});
