import { describe, expect, it } from 'vitest';
import { layoutFor } from './pageLayout';
import { stripTop } from './stripTop';

describe('stripTop', () => {
	it.each([
		[390, 677],
		[390, 844],
		[844, 390],
	])('covers the strip’s top by the row of buttons at %i×%i', (width, height) => {
		const layout = layoutFor(width, height);
		expect(layout).toBe('phone');
		expect(stripTop(layout, 56)).toBe(56);
		expect(stripTop(layout, 103)).toBe(103);
	});

	it('covers nothing on a computer, where the column has the room', () => {
		expect(stripTop(layoutFor(1280, 720), 56)).toBe(0);
	});

	it('covers nothing before the row is measured', () => {
		expect(stripTop(layoutFor(390, 844), 0)).toBe(0);
	});
});
