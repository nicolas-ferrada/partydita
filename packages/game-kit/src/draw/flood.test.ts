import { describe, expect, it } from 'vitest';
import { FILL, INKS, PAPER, SIDE } from './drawing';
import {
	colorsOf,
	FILL_TOLERANCE,
	FILL_TUCK,
	fillRegion,
	flood,
	recolor,
	regionOf,
	type Rgb,
	rgbOf,
	shareOf,
	tuck,
	TUCKED,
} from './flood';

const WHITE = rgbOf(PAPER);
const BLACK = rgbOf(INKS[0].color);
const RED = rgbOf(INKS[1].color);

/** A raster `side` by `side`, each pixel the color `at` gives it. */
function raster(side: number, at: (x: number, y: number) => Rgb): Uint8ClampedArray {
	const pixels = new Uint8ClampedArray(side * side * 4);
	for (let y = 0; y < side; y++) {
		for (let x = 0; x < side; x++) {
			const i = (y * side + x) * 4;
			pixels.set([...at(x, y), 255], i);
		}
	}
	return pixels;
}

/** `rows` of a mask, as strings of its marks, `side` wide. */
function picture(mask: Uint8Array, side: number): string[] {
	const rows: string[] = [];
	for (let y = 0; y < mask.length / side; y++)
		rows.push([...mask.subarray(y * side, (y + 1) * side)].join(''));
	return rows;
}

/** `share` of `a` and the rest of `b`, as a line's soft edge is. */
const blend = (a: Rgb, b: Rgb, share: number): Rgb => [
	Math.round(a[0] * share + b[0] * (1 - share)),
	Math.round(a[1] * share + b[1] * (1 - share)),
	Math.round(a[2] * share + b[2] * (1 - share)),
];

/** Halfway between two colors. */
const mix = (a: Rgb, b: Rgb): Rgb => blend(a, b, 0.5);

describe('the bucket’s area', () => {
	// A black ring around the middle of an 8-pixel square: paper inside and out.
	const ring = (x: number, y: number): boolean =>
		(x === 2 || x === 5 || y === 2 || y === 5) && x >= 2 && x <= 5 && y >= 2 && y <= 5;

	it('fills the paper inside a closed line and nothing past it', () => {
		const pixels = raster(8, (x, y) => (ring(x, y) ? BLACK : WHITE));
		expect(picture(flood(pixels, 8, 3, 3), 8)).toEqual([
			'00000000',
			'00000000',
			'00000000',
			'00011000',
			'00011000',
			'00000000',
			'00000000',
			'00000000',
		]);
	});

	it('fills all the paper outside it, around it', () => {
		const pixels = raster(8, (x, y) => (ring(x, y) ? BLACK : WHITE));
		const mask = flood(pixels, 8, 0, 0);
		expect(mask.reduce((sum, each) => sum + each, 0)).toBe(64 - 16);
		expect(mask[3 * 8 + 3]).toBe(0);
	});

	it('fills a line pressed on, as far as it goes', () => {
		const pixels = raster(8, (x, y) => (ring(x, y) ? BLACK : WHITE));
		expect(flood(pixels, 8, 2, 2).reduce((sum, each) => sum + each, 0)).toBe(12);
	});

	it('never slips through a line from corner to corner', () => {
		// A diagonal black line across a 4-pixel square.
		const pixels = raster(4, (x, y) => (x === y ? BLACK : WHITE));
		expect(picture(flood(pixels, 4, 3, 0), 4)).toEqual(['0111', '0011', '0001', '0000']);
	});

	it('takes colors within its tolerance of the one pressed, and none past it', () => {
		const near: Rgb = [255 - FILL_TOLERANCE, 255, 255];
		const far: Rgb = [255 - FILL_TOLERANCE - 1, 255, 255];
		const pixels = raster(3, (x) => [WHITE, near, far][x] ?? WHITE);
		expect(picture(flood(pixels, 3, 0, 0), 3)).toEqual(['110', '110', '110']);
	});

	it('keeps every pair of the drawing’s colors apart, with room for a canvas’s noise', () => {
		const all = [WHITE, ...INKS.map((ink) => rgbOf(ink.color))];
		for (const [i, a] of all.entries()) {
			for (const b of all.slice(i + 1)) {
				const gap = Math.max(...a.map((part, k) => Math.abs(part - (b[k] ?? 0))));
				expect(gap).toBeGreaterThan(FILL_TOLERANCE * 2);
			}
		}
	});
});

describe('the fill’s edge', () => {
	// A paper square with a black line down its fifth column, its soft edge on either side.
	const SOFT = mix(WHITE, BLACK);
	const lined = (x: number): Rgb => (x === 4 ? BLACK : x === 3 || x === 5 ? SOFT : WHITE);

	it('takes the line’s soft edge, and never the line', () => {
		const pixels = raster(8, lined);
		const mask = flood(pixels, 8, 0, 0);
		expect(picture(mask, 8)[0]).toBe('11100000');
		tuck(mask, pixels, 8, [WHITE, BLACK]);
		expect(picture(mask, 8)).toEqual(Array.from({ length: 8 }, () => `111${TUCKED}0000`));
	});

	it('doesn’t eat into the line however often its area is filled again', () => {
		const pixels = raster(8, lined);
		const first = flood(pixels, 8, 0, 0);
		tuck(first, pixels, 8, [WHITE, BLACK]);
		// The area painted red, as the first fill left it, and filled again.
		const again = raster(8, (x, y) => (first[y * 8 + x] ? RED : lined(x)));
		const second = flood(again, 8, 0, 0);
		tuck(second, again, 8, [WHITE, BLACK, RED]);
		const covered = (mask: Uint8Array): Uint8Array => mask.map((mark) => (mark === 0 ? 0 : 1));
		expect(picture(covered(second), 8)).toEqual(picture(covered(first), 8));
	});

	it('takes the mixed colors only so deep', () => {
		// Five columns of a soft edge from the paper on.
		const pixels = raster(8, (x) => (x === 0 ? WHITE : x <= 5 ? SOFT : BLACK));
		const mask = flood(pixels, 8, 0, 0);
		tuck(mask, pixels, 8, [WHITE, BLACK]);
		const tucked = String(TUCKED);
		expect(picture(mask, 8)[0]).toBe(`1${tucked.repeat(FILL_TUCK)}`.padEnd(8, '0'));
		tuck(mask, pixels, 8, [WHITE, BLACK], 2);
		expect(picture(mask, 8)[0]).toBe(`1${tucked.repeat(FILL_TUCK + 2)}`.padEnd(8, '0'));
	});
});

describe('the colors drawn so far', () => {
	it('are the paper’s, then each stroke’s once: the eraser’s the paper, a fill’s its ink', () => {
		const stroke = { thickness: 0, eraser: false, points: [1, 1], ms: 0 };
		expect(
			colorsOf([
				{ ...stroke, ink: 0 },
				{ ...stroke, ink: 1, eraser: true },
				{ ...stroke, ink: 0 },
				{ ...stroke, ink: 1, thickness: FILL },
			]),
		).toEqual([WHITE, BLACK, RED]);
	});

	it('leave out a mix that comes close to an ink not drawn', () => {
		// Black's soft edge on the paper, a third of the way, as close to gray as can be.
		const soft: Rgb = [173, 173, 182];
		const pixels = raster(3, (x) => [WHITE, soft, BLACK][x] ?? WHITE);
		const mask = flood(pixels, 3, 0, 0);
		tuck(mask, pixels, 3, [WHITE, BLACK]);
		expect(picture(mask, 3)).toEqual(Array.from({ length: 3 }, () => `1${TUCKED}0`));
	});
});

describe('a fill’s region', () => {
	it('keeps the box around the area, a clear pixel more on each side within the square', () => {
		const mask = new Uint8Array(16);
		mask[1 * 4 + 1] = 1;
		mask[2 * 4 + 1] = TUCKED;
		expect(regionOf(mask, 4, () => 0.4)).toEqual({
			left: 0,
			top: 0,
			width: 3,
			height: 4,
			cover: Uint8Array.from([0, 0, 0, 0, 255, 0, 0, 102, 0, 0, 0, 0]),
		});
		expect(regionOf(new Uint8Array(16), 4)).toBeUndefined();
	});

	it('fills from a press on the square’s far edge, its last pixel', () => {
		const pixels = raster(SIDE, () => WHITE);
		expect(fillRegion(pixels, SIDE, SIDE, [WHITE])).toMatchObject({
			left: 0,
			top: 0,
			width: SIDE,
			height: SIDE,
		});
	});

	it('covers a line’s soft edge as much as the fill’s color was of it, a little at least', () => {
		const mask = Uint8Array.from([1, TUCKED, 0, 0]);
		expect(regionOf(mask, 2, () => 0)?.cover).toEqual(Uint8Array.from([255, 1, 0, 0]));
	});
});

describe('how much of a soft edge is the filled color', () => {
	/** One pixel of `color`, as a raster reads back. */
	const one = (color: Rgb): Uint8ClampedArray => Uint8ClampedArray.from([...color, 255]);

	it('is as much as the line left of it, against the color drawn it’s mixed with', () => {
		const quarter = blend(WHITE, BLACK, 0.25);
		expect(shareOf(one(quarter), 0, WHITE, [WHITE, BLACK, RED])).toBeCloseTo(0.25, 2);
		expect(shareOf(one(mix(RED, BLACK)), 0, RED, [WHITE, BLACK, RED])).toBeCloseTo(0.5, 2);
	});

	it('is whole where nothing else was drawn to mix with', () => {
		expect(shareOf(one(mix(WHITE, BLACK)), 0, WHITE, [WHITE])).toBe(1);
	});
});

describe('a fill’s pixels on the raster', () => {
	it('are its color where it covers them whole, and keep a soft edge just as soft', () => {
		const quarter = blend(WHITE, BLACK, 0.25);
		const pixels = raster(3, (x) => [WHITE, quarter, BLACK][x] ?? WHITE).subarray(0, 12);
		const area = {
			left: 0,
			top: 0,
			width: 3,
			height: 1,
			cover: Uint8Array.from([255, 64, 0]),
			from: WHITE,
		};
		recolor(pixels, area, RED);
		expect([...pixels.subarray(0, 4)]).toEqual([...RED, 255]);
		const edge = [...pixels.subarray(4, 7)];
		for (const [k, part] of blend(RED, BLACK, 0.25).entries())
			expect(Math.abs((edge[k] ?? 0) - part)).toBeLessThanOrEqual(1);
		expect([...pixels.subarray(8, 12)]).toEqual([...BLACK, 255]);
	});

	it('leave a fill over it as far into the line’s soft edge as it was, and no further', () => {
		// The paper, then a soft edge a quarter paper and the line, at the square's right side; filled
		// red, then filled again from the red.
		const quarter = blend(WHITE, BLACK, 0.25);
		const pixels = raster(SIDE, (x) => (x < SIDE - 2 ? WHITE : x === SIDE - 2 ? quarter : BLACK));
		const first = fillRegion(pixels, 0, 0, [WHITE, BLACK]);
		// Its box is the whole square, so its pixels are the raster's.
		expect(first?.width).toBe(SIDE);
		if (!first) return;
		recolor(pixels, first, RED);
		const again = fillRegion(pixels, 0, 0, [WHITE, BLACK, RED]);
		expect(again?.from).toEqual(RED);
		let most = 0;
		for (const [i, share] of first.cover.entries())
			most = Math.max(most, Math.abs(share - (again?.cover[i] ?? 0)));
		expect(most).toBeLessThanOrEqual(1);
		expect(first.cover[SIDE - 2]).toBe(64);
		expect(first.cover[SIDE - 1]).toBe(0);
	});
});
