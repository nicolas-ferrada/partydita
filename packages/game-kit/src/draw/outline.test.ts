import { describe, expect, it } from 'vitest';
import { SIDE } from './drawing';
import type { Region } from './flood';
import { depthOf, OUTLINE_REACH, traceOutline, type Tracer } from './outline';

/** The closed lines a tracer was given, each as its points. */
function trace(region: Region, reach?: number): number[][][] {
	const loops: number[][][] = [];
	let loop: number[][] = [];
	const tracer: Tracer = {
		moveTo: (x, y) => {
			loop = [[x, y]];
		},
		lineTo: (x, y) => {
			loop.push([x, y]);
		},
		closePath: () => {
			loops.push(loop);
		},
	};
	traceOutline(region, tracer, reach);
	return loops;
}

/** A closed line's area, more than 0 going round clockwise on the screen, less going the other way. */
function areaOf(loop: number[][]): number {
	let twice = 0;
	for (const [k, [x0 = 0, y0 = 0] = []] of loop.entries()) {
		const [x1 = 0, y1 = 0] = loop[(k + 1) % loop.length] ?? [];
		twice += x0 * y1 - x1 * y0;
	}
	return twice / 2;
}

const total = (loops: number[][][]): number => loops.reduce((sum, loop) => sum + areaOf(loop), 0);

/** A region of `rows` of cover, at `left`, `top`. */
function regionOf(rows: number[][], left = 10, top = 10): Region {
	const width = rows[0]?.length ?? 0;
	return { left, top, width, height: rows.length, cover: Uint8Array.from(rows.flat()) };
}

describe('a fill’s outline', () => {
	// How far from a whole pixel's center the outline crosses toward a clear one's.
	const reach = 0.5 + OUTLINE_REACH;

	it('rounds a lone pixel to a diamond about its size, centered on it', () => {
		const loops = trace(
			regionOf([
				[0, 0, 0],
				[0, 255, 0],
				[0, 0, 0],
			]),
		);
		expect(loops).toHaveLength(1);
		const [diamond = []] = loops;
		expect(diamond).toHaveLength(4);
		expect(areaOf(diamond)).toBeCloseTo(2 * reach * reach, 6);
		const xs = diamond.map(([x = 0]) => x);
		expect(Math.min(...xs)).toBeCloseTo(11.5 - reach, 6);
		expect(Math.max(...xs)).toBeCloseTo(11.5 + reach, 6);
	});

	it('goes once round a whole area, just past its pixels', () => {
		const whole = Array.from({ length: 3 }, () => [0, 255, 255, 255, 255, 0]);
		const loops = trace(regionOf([[0, 0, 0, 0, 0, 0], ...whole, [0, 0, 0, 0, 0, 0]]));
		expect(loops).toHaveLength(1);
		// From the 4 by 3 pixels' outer centers out as far as `reach`, its corners cut.
		const corner = (reach * reach) / 2;
		expect(total(loops)).toBeCloseTo((3 + 2 * reach) * (2 + 2 * reach) - 4 * corner, 6);
	});

	it('goes round a hole the other way, so that the hole stays clear', () => {
		const rows = [
			[0, 0, 0, 0, 0],
			[0, 255, 255, 255, 0],
			[0, 255, 0, 255, 0],
			[0, 255, 255, 255, 0],
			[0, 0, 0, 0, 0],
		];
		const loops = trace(regionOf(rows));
		expect(loops).toHaveLength(2);
		const areas = loops.map(areaOf).sort((a, b) => a - b);
		expect(areas[0]).toBeLessThan(0);
		expect(areas[1]).toBeGreaterThan(0);
		// The hole: the diamond a lone clear pixel leaves, as big as a lone whole pixel's the other way.
		const hole = 0.5 - OUTLINE_REACH;
		expect(areas[0]).toBeCloseTo(-2 * hole * hole, 6);
	});

	it('puts a soft edge as far across its pixel as the fill covers it, and reaches on past it', () => {
		const loops = trace(regionOf(Array.from({ length: 6 }, () => [255, 128, 0, 0])));
		// Away from the box's top and bottom, where the edge turns.
		const off = loops
			.flat()
			.filter(([x = 0, y = 0]) => x > 11.5 && y >= 11.5 && y <= 14.5)
			.map(([x = 0]) => x);
		expect(off.length).toBeGreaterThan(0);
		for (const x of off) expect(x).toBeCloseTo(11 + 128 / 255 + OUTLINE_REACH, 6);
	});

	it('runs a slanted edge straight, wherever it falls in a pixel', () => {
		// A half-plane, the side of a line at 30 degrees, its pixels covered as a canvas covers them.
		const [nx, ny] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
		const k = 0.4 * 16 * (nx + ny);
		const inside = (x: number, y: number): boolean => x * nx + y * ny < k;
		const rows = Array.from({ length: 16 }, (_, y) =>
			Array.from({ length: 16 }, (_, x) => {
				let count = 0;
				for (let sy = 0; sy < 32; sy++)
					for (let sx = 0; sx < 32; sx++)
						if (inside(x + (sx + 0.5) / 32, y + (sy + 0.5) / 32)) count++;
				return Math.round((count / 1024) * 255);
			}),
		);
		const off = trace(regionOf(rows, 0, 0))
			.flat()
			.filter(([x = 0, y = 0]) => x > 2 && y > 2 && x < 14 && y < 14);
		expect(off.length).toBeGreaterThan(10);
		for (const [x = 0, y = 0] of off)
			expect(Math.abs(x * nx + y * ny - k - OUTLINE_REACH)).toBeLessThan(0.05);
	});

	it('reaches past the square’s own edge where the fill does', () => {
		const rows = Array.from({ length: 2 }, () => [255, 255, 0]);
		const points = trace(regionOf(rows, 0, SIDE - 2)).flat();
		expect(Math.min(...points.map(([x = 0]) => x))).toBeLessThan(0);
		expect(Math.max(...points.map(([, y = 0]) => y))).toBeGreaterThan(SIDE);
	});

	it('takes in more of a soft pixel the further it reaches', () => {
		const rows = [[255, 100, 0]];
		expect(total(trace(regionOf(rows), 0.4))).toBeGreaterThan(total(trace(regionOf(rows), 0)));
	});
});

describe('how far inside an edge a pixel’s center is', () => {
	const slant = Math.SQRT1_2;

	it('is as much as it’s covered past half, where the edge runs along the rows or the columns', () => {
		expect(depthOf(0.25, 1, 0)).toBeCloseTo(-0.25, 9);
		expect(depthOf(0.9, 0, -1)).toBeCloseTo(0.4, 9);
	});

	it('is half a diagonal from a corner, across an edge at 45 degrees', () => {
		expect(depthOf(0, slant, slant)).toBeCloseTo(-slant, 9);
		expect(depthOf(0.5, -slant, slant)).toBeCloseTo(0, 9);
		expect(depthOf(1, slant, -slant)).toBeCloseTo(slant, 9);
		// A corner's triangle an eighth of the pixel: its long side half a diagonal from the corner.
		expect(depthOf(0.125, slant, slant)).toBeCloseTo(0.5 * slant - slant, 9);
	});

	it('goes on without a jump from a corner’s triangle to the middle', () => {
		const [nx, ny] = [Math.cos(0.4), Math.sin(0.4)];
		const corner = (0.5 * ny) / nx;
		expect(depthOf(corner - 1e-9, nx, ny)).toBeCloseTo(depthOf(corner + 1e-9, nx, ny), 6);
		expect(depthOf(1 - corner - 1e-9, nx, ny)).toBeCloseTo(depthOf(1 - corner + 1e-9, nx, ny), 6);
	});
});
