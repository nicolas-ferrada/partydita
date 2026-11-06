import { describe, expect, it } from 'vitest';
import { thickFor } from './thickness';

describe('thickFor', () => {
	it('keeps the lines as drawn on a canvas 700 pixels tall or taller', () => {
		expect(thickFor(700)).toBe(1);
		expect(thickFor(1080)).toBe(1);
	});

	it('thickens them on a shorter canvas, in proportion', () => {
		expect(thickFor(350)).toBe(2);
		expect(thickFor(280)).toBe(2.5);
	});

	it('never thickens them more than four times', () => {
		expect(thickFor(100)).toBe(4);
		expect(thickFor(1)).toBe(4);
	});
});
