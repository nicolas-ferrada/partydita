import { describe, expect, it } from 'vitest';
import { BUBBLE_COUNT, bubbles, seeded } from './bubbles';
import { BOKEH_COLORS } from './palette';

describe('bubbles', () => {
	it('are the same fourteen on every screen', () => {
		expect(bubbles()).toEqual(bubbles());
		expect(bubbles()).toHaveLength(BUBBLE_COUNT);
	});

	it('rise slowly, are soft circles of the bokeh’s colors, in their order', () => {
		for (const [i, bubble] of bubbles().entries()) {
			expect(bubble.speed).toBeGreaterThanOrEqual(0.015);
			expect(bubble.speed).toBeLessThanOrEqual(0.045);
			expect(bubble.radius).toBeGreaterThanOrEqual(18);
			expect(bubble.radius).toBeLessThanOrEqual(64);
			expect(bubble.x).toBeGreaterThanOrEqual(0);
			expect(bubble.x).toBeLessThan(1);
			expect(bubble.color).toBe(BOKEH_COLORS[i % BOKEH_COLORS.length]);
		}
	});
});

describe('seeded', () => {
	it('gives the same numbers for the same seed, and others for another', () => {
		const a = seeded(7);
		const b = seeded(7);
		const first = [a(), a(), a()];
		expect([b(), b(), b()]).toEqual(first);
		expect(seeded(8)()).not.toBe(first[0]);
		for (const n of first) expect(n >= 0 && n < 1).toBe(true);
	});
});
