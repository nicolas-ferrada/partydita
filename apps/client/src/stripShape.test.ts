import { describe, expect, it } from 'vitest';
import { layoutFor } from './pageLayout';
import { stripShape } from './stripShape';

describe('stripShape', () => {
	it.each([
		[1000, 600],
		[1024, 768],
		[1280, 720],
		[1280, 800],
		[1366, 768],
		[1920, 1080],
	])(
		'makes the strip a column beside the game on a computer at %i×%i, whether or not it needs the height',
		(width, height) => {
			const layout = layoutFor(width, height);
			expect(layout).toBe('computer');
			expect(stripShape(layout, true)).toEqual(stripShape(layout, false));
			expect(stripShape(layout, true)).toEqual({ kind: 'column' });
		},
	);

	it.each([
		[360, 640],
		[390, 844],
		[844, 390],
		[932, 430],
	])(
		'shrinks the strip along the top to the band at %i×%i while the game needs the height',
		(width, height) => {
			const layout = layoutFor(width, height);
			expect(layout).toBe('phone');
			expect(stripShape(layout, true)).toEqual({ kind: 'band' });
			expect(stripShape(layout, false)).toEqual({ kind: 'wide' });
		},
	);

	it('makes the strip a column on the film of the plaza, which takes the whole screen', () => {
		expect(stripShape('phone', false, true)).toEqual({ kind: 'column' });
		expect(stripShape('phone', true, true)).toEqual({ kind: 'column' });
		expect(stripShape('computer', false, true)).toEqual({ kind: 'column' });
	});
});
