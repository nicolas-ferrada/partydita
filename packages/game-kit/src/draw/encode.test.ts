import { describe, expect, it } from 'vitest';
import { type Drawing, FILL, type Stroke } from './drawing';
import { decodeDrawing, encodeDrawing, MOST_FILLS } from './encode';

const drawing: Drawing = [
	{ ink: 0, thickness: 0, eraser: false, points: [0, 0], ms: 0 },
	{ ink: 9, thickness: 2, eraser: false, points: [512, 512, 0, 0, 300, 20, 301, 19], ms: 1230 },
	{ ink: 6, thickness: FILL, eraser: false, points: [40, 500], ms: 0 },
	{ ink: 3, thickness: 1, eraser: true, points: [100, 100, 140, 90], ms: 450 },
];

describe('a drawing in bytes', () => {
	it('reads back as it was written', () => {
		expect(decodeDrawing(encodeDrawing(drawing))).toEqual(drawing);
		expect(decodeDrawing(encodeDrawing([]))).toEqual([]);
	});

	it('keeps a stroke’s time in steps of 10 ms', () => {
		const [stroke] = decodeDrawing(
			encodeDrawing([{ ink: 0, thickness: 0, eraser: false, points: [1, 1], ms: 1234 }]),
		)!;
		expect(stroke?.ms).toBe(1230);
	});

	it('takes a byte for each small step, so that a long scribble stays small', () => {
		// A scribble of 1,000 points, each a few units from the one before.
		const points = Array.from({ length: 1000 }, (_, i) => [
			256 + Math.round(40 * Math.sin(i / 7)),
			256 + Math.round(40 * Math.cos(i / 5)),
		]).flat();
		const bytes = encodeDrawing([{ ink: 0, thickness: 0, eraser: false, points, ms: 9000 }]);
		expect(bytes.length).toBeLessThan(2 * 1000 + 16);
	});

	it('isn’t a drawing when anything is off', () => {
		const good = encodeDrawing(drawing);
		expect(decodeDrawing(new Uint8Array())).toBeUndefined();
		expect(decodeDrawing(Uint8Array.from([2, ...good.slice(1)]))).toBeUndefined();
		expect(decodeDrawing(good.slice(0, -1))).toBeUndefined();
		expect(decodeDrawing(Uint8Array.from([...good, 0]))).toBeUndefined();
	});

	it('refuses an ink the list doesn’t have, or a bit the style doesn’t use', () => {
		// Version, one stroke, then the style byte: ink 15, which there isn't.
		expect(decodeDrawing(Uint8Array.from([1, 1, 0x0f, 0, 1, 5, 5]))).toBeUndefined();
		// A bit the style doesn't use.
		expect(decodeDrawing(Uint8Array.from([1, 1, 0x40, 0, 1, 5, 5]))).toBeUndefined();
		expect(decodeDrawing(Uint8Array.from([1, 1, 0x00, 0, 1, 5, 5]))).toEqual([
			{ ink: 0, thickness: 0, eraser: false, points: [5, 5], ms: 0 },
		]);
	});

	// The same bytes the server's contract tests, byte for byte.
	it('writes a fill as thickness 3 with its one point, and reads it back', () => {
		const fill: Drawing = [{ ink: 4, thickness: FILL, eraser: false, points: [256, 300], ms: 0 }];
		const bytes = [1, 1, 0x34, 0, 1, 128, 2, 172, 2];
		expect(FILL).toBe(3);
		expect([...encodeDrawing(fill)]).toEqual(bytes);
		expect(decodeDrawing(Uint8Array.from(bytes))).toEqual(fill);
	});

	it('refuses a fill with the eraser, with two points or with none', () => {
		expect(decodeDrawing(Uint8Array.from([1, 1, 0xb0, 0, 1, 5, 5]))).toBeUndefined();
		expect(decodeDrawing(Uint8Array.from([1, 1, 0x30, 0, 2, 5, 5, 0, 0]))).toBeUndefined();
		expect(decodeDrawing(Uint8Array.from([1, 1, 0x30, 0, 0]))).toBeUndefined();
	});

	it('reads 32 fills and refuses a 33rd, with strokes past them still fine', () => {
		const fills = (n: number): Stroke[] =>
			Array.from({ length: n }, (_, i) => ({
				ink: i % 2,
				thickness: FILL,
				eraser: false,
				points: [5, 5],
				ms: 0,
			}));
		const line: Stroke = { ink: 0, thickness: 0, eraser: false, points: [1, 1], ms: 0 };
		expect(MOST_FILLS).toBe(32);
		expect(decodeDrawing(encodeDrawing(fills(MOST_FILLS)))).toHaveLength(32);
		expect(decodeDrawing(encodeDrawing([...fills(MOST_FILLS), line]))).toHaveLength(33);
		expect(decodeDrawing(encodeDrawing(fills(MOST_FILLS + 1)))).toBeUndefined();
	});

	it('reads a drawing from before the fill as it did', () => {
		expect(decodeDrawing(Uint8Array.from([1, 1, 0xa3, 2, 2, 5, 5, 2, 0]))).toEqual([
			{ ink: 3, thickness: 2, eraser: true, points: [5, 5, 6, 5], ms: 20 },
		]);
	});

	it('refuses a point off the square, and a stroke with no points', () => {
		// x = 600, as a varint: 0xd8 0x04.
		expect(decodeDrawing(Uint8Array.from([1, 1, 0, 0, 1, 0xd8, 0x04, 5]))).toBeUndefined();
		// A step to -1.
		expect(decodeDrawing(Uint8Array.from([1, 1, 0, 0, 2, 0, 0, 1, 0]))).toBeUndefined();
		expect(decodeDrawing(Uint8Array.from([1, 1, 0, 0, 0]))).toBeUndefined();
	});

	it('refuses more strokes or points than anyone draws, before building them', () => {
		// 100,000 strokes, as a varint: 0xa0 0x8d 0x06.
		expect(decodeDrawing(Uint8Array.from([1, 0xa0, 0x8d, 0x06]))).toBeUndefined();
		// One stroke of 100,000 points.
		expect(decodeDrawing(Uint8Array.from([1, 1, 0, 0, 0xa0, 0x8d, 0x06, 0, 0]))).toBeUndefined();
	});
});
