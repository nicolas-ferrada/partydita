import { describe, expect, it } from 'vitest';
import {
	colorOf,
	ERASER_SCALE,
	FILL,
	INKS,
	isFill,
	movedFrom,
	PAPER,
	pointCount,
	SIDE,
	type Stroke,
	THICKNESSES,
	unitsAt,
	widthOf,
} from './drawing';

const stroke = (over: Partial<Stroke> = {}): Stroke => ({
	ink: 1,
	thickness: 1,
	eraser: false,
	points: [10, 10],
	ms: 100,
	...over,
});

describe('a drawing’s format', () => {
	it('fits its inks, its thicknesses and the fill in a stroke’s style byte', () => {
		expect(INKS.length).toBeLessThanOrEqual(16);
		expect(FILL).toBe(THICKNESSES.length);
		expect(FILL).toBeLessThanOrEqual(3);
	});

	it('paints a stroke in its ink, and the eraser’s in the paper', () => {
		expect(colorOf(stroke())).toBe(INKS[1].color);
		expect(colorOf(stroke({ eraser: true }))).toBe(PAPER);
	});

	it('tells a fill from a line, and paints it in its ink', () => {
		expect(isFill(stroke({ thickness: FILL }))).toBe(true);
		expect(isFill(stroke())).toBe(false);
		expect(colorOf(stroke({ thickness: FILL }))).toBe(INKS[1].color);
	});

	it('makes the eraser wider than the pen at the same thickness, and a fill no line', () => {
		expect(widthOf(stroke())).toBe(THICKNESSES[1].units);
		expect(widthOf(stroke({ eraser: true }))).toBe(THICKNESSES[1].units * ERASER_SCALE);
		expect(widthOf(stroke({ thickness: FILL }))).toBe(0);
	});

	it('counts every stroke’s points, a fill’s one too', () => {
		expect(pointCount([stroke({ points: [1, 1, 2, 2] }), stroke()])).toBe(3);
		expect(pointCount([stroke({ thickness: FILL })])).toBe(1);
	});
});

describe('unitsAt', () => {
	const box = { left: 100, top: 50, width: 256, height: 256 };

	it('maps the screen onto the square in whole units', () => {
		expect(unitsAt(100, 50, box)).toEqual([0, 0]);
		expect(unitsAt(228, 178, box)).toEqual([SIDE / 2, SIDE / 2]);
		expect(unitsAt(356, 306, box)).toEqual([SIDE, SIDE]);
		expect(unitsAt(100.3, 50.6, box)).toEqual([1, 1]);
	});

	it('keeps a pointer that ran off the square on its edge', () => {
		expect(unitsAt(0, 1000, box)).toEqual([0, SIDE]);
	});
});

describe('movedFrom', () => {
	it('keeps a stroke’s first point and any that moved, not one in the same place', () => {
		expect(movedFrom([], 3, 4)).toBe(true);
		expect(movedFrom([3, 4], 3, 4)).toBe(false);
		expect(movedFrom([3, 4], 3, 5)).toBe(true);
	});
});
