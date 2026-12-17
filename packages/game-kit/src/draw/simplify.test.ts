import { describe, expect, it } from 'vitest';
import { simplify } from './simplify';

describe('simplify', () => {
	it('keeps a dot, and a line’s two ends', () => {
		expect(simplify([5, 5])).toEqual([5, 5]);
		expect(simplify([0, 0, 9, 9])).toEqual([0, 0, 9, 9]);
	});

	it('drops the same point twice in a row', () => {
		expect(simplify([5, 5, 5, 5, 5, 5])).toEqual([5, 5]);
	});

	it('drops the points of a straight run, and keeps its ends', () => {
		const run = Array.from({ length: 50 }, (_, i) => [i * 2, i]).flat();
		expect(simplify(run)).toEqual([0, 0, 98, 49]);
	});

	it('keeps a corner, and drops what strays less than the tolerance', () => {
		expect(simplify([0, 0, 10, 0, 10, 10])).toEqual([0, 0, 10, 0, 10, 10]);
		expect(simplify([0, 0, 5, 1, 10, 0])).toEqual([0, 0, 10, 0]);
		expect(simplify([0, 0, 5, 2, 10, 0])).toEqual([0, 0, 5, 2, 10, 0]);
	});

	it('keeps a stroke that doubles back along its own line, past where it ends', () => {
		expect(simplify([100, 100, 400, 100, 200, 100])).toEqual([100, 100, 400, 100, 200, 100]);
		expect(simplify([100, 100, 50, 100, 200, 100])).toEqual([100, 100, 50, 100, 200, 100]);
	});

	it('keeps a circle round with far fewer points', () => {
		const circle = Array.from({ length: 400 }, (_, i) => {
			const angle = (i / 400) * Math.PI * 2;
			return [Math.round(256 + 100 * Math.cos(angle)), Math.round(256 + 100 * Math.sin(angle))];
		}).flat();
		const kept = simplify(circle);
		expect(kept.length / 2).toBeGreaterThan(20);
		expect(kept.length / 2).toBeLessThan(120);
	});

	it('thins a long stroke without running out of stack', () => {
		const zigzag = Array.from({ length: 100_000 }, (_, i) => [i % 512, (i * 7) % 512]).flat();
		expect(() => simplify(zigzag)).not.toThrow();
	});
});
