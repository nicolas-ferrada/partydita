import { RADIUS } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import { layoutFor } from './pageLayout';
import { stripFoot } from './stripFoot';

describe('stripFoot', () => {
	it.each([
		[360, 640],
		[390, 677],
		[390, 844],
		[844, 390],
		[932, 430],
	])(
		'covers the strip’s foot by the panel’s rounded top at %i×%i, where the panel goes under the strip',
		(width, height) => {
			const layout = layoutFor(width, height);
			expect(layout).toBe('phone');
			expect(stripFoot(layout)).toBe(RADIUS.panel.phone);
			expect(stripFoot(layout)).toBe(26);
		},
	);

	it.each([
		[1000, 600],
		[1280, 720],
		[1920, 1080],
	])('covers nothing at %i×%i, where the panel goes beside the column', (width, height) => {
		const layout = layoutFor(width, height);
		expect(layout).toBe('computer');
		expect(stripFoot(layout)).toBe(0);
	});
});
