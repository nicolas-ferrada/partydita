import { describe, expect, it } from 'vitest';
import { createNavGrid, type Point } from '../nav/grid';
import { slide } from './slide';

const BOX = { x0: 0, x1: 10, z0: 0, z1: 10 };
// A wall along x = 5 to 6, from z = 2 to 8, and a round pillar.
const grid = createNavGrid(
	BOX,
	[
		{ kind: 'rect', x: 5.5, z: 5, hx: 0.5, hz: 3 },
		{ kind: 'circle', x: 8, z: 8, r: 0.8 },
	],
	0,
	0.25,
);

/** Takes `steps` steps of (dx, dz) from `from`, every one of them on free ground. */
function walk(from: Point, dx: number, dz: number, steps: number): Point {
	let at = from;
	for (let i = 0; i < steps; i++) {
		at = slide(grid, at, dx, dz);
		expect(grid.isFree(at.x, at.z), `${at.x}, ${at.z}`).toBe(true);
	}
	return at;
}

describe('slide', () => {
	it('goes straight ahead on open ground', () => {
		const to = slide(grid, { x: 2, z: 2 }, 0.03, 0.04);
		expect(to.x).toBeCloseTo(2.03);
		expect(to.z).toBeCloseTo(2.04);
	});

	it('stays put for a step of nothing', () => {
		const from = { x: 2, z: 2 };
		expect(slide(grid, from, 0, 0)).toBe(from);
	});

	it('stops at a wall pushed head-on, and never passes through it', () => {
		const end = walk({ x: 3, z: 5 }, 0.05, 0, 200);
		expect(end.x).toBeLessThan(5);
		expect(end.x).toBeGreaterThan(4.6);
		expect(end.z).toBeCloseTo(5, 6);
	});

	it('slides along a wall pushed at an angle, at about the share of the push along it', () => {
		// Pushed at 30 degrees off the wall's face: along it goes about sin(30) of each step.
		const step = 0.04;
		const dx = step * Math.cos(Math.PI / 6);
		const dz = step * Math.sin(Math.PI / 6);
		const start = walk({ x: 4.5, z: 3 }, dx, dz, 40);
		const end = walk(start, dx, dz, 50);
		expect(end.x).toBeLessThan(5);
		const along = (end.z - start.z) / 50;
		expect(along).toBeGreaterThan(step * 0.4);
		expect(along).toBeLessThanOrEqual(step);
	});

	it('goes on past the end of a wall it slid along', () => {
		const end = walk({ x: 4.5, z: 6 }, 0.03, 0.03, 200);
		expect(end.x).toBeGreaterThan(6);
		expect(end.z).toBeGreaterThan(8);
	});

	it('slides around a round pillar pushed a little off its middle', () => {
		// Nearly head-on, it creeps along at first, as only a little of the push goes round.
		const end = walk({ x: 6.8, z: 7.9 }, 0.04, 0, 200);
		expect(end.x).toBeGreaterThan(9);
	});

	it('steps out of a blocked cell only toward the free ground', () => {
		// In the wall's cells, near its left face.
		const inside = { x: 5.1, z: 5 };
		expect(grid.isFree(inside.x, inside.z)).toBe(false);
		const exit = grid.nearestFree(inside.x, inside.z);
		const away = (p: Point): number => Math.hypot(p.x - exit.x, p.z - exit.z);
		// Pushed deeper in, it only creeps along toward the way out.
		expect(away(slide(grid, inside, 0.04, 0))).toBeLessThan(away(inside));
		let at: Point = inside;
		for (let i = 0; i < 20 && !grid.isFree(at.x, at.z); i++) at = slide(grid, at, -0.04, 0);
		expect(grid.isFree(at.x, at.z)).toBe(true);
	});
});
