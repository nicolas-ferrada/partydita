import { describe, expect, it } from 'vitest';
import { shapeFor } from '../pageLayout';
import { afterGamePlace } from './afterGamePlace';

describe('afterGamePlace', () => {
	it.each([
		[1000, 600],
		[1280, 720],
		[1920, 1080],
	])(
		'stands over the margin beside the table’s column at %i×%i, where the table takes the whole screen',
		(width, height) => {
			const { layout } = shapeFor(width, height);
			expect(layout).toBe('computer');
			expect(afterGamePlace(layout, true, false)).toBe('margin');
		},
	);

	it.each([
		[1000, 600],
		[1280, 720],
		[1920, 1080],
	])(
		'stands over the plaza’s column at %i×%i, where it shows beside the table',
		(width, height) => {
			const { layout } = shapeFor(width, height);
			expect(afterGamePlace(layout, true, true)).toBe('column');
		},
	);

	it.each([
		[640, 360],
		[390, 844],
	])(
		'stays at the top on a phone’s %i×%i, with the plaza beside the table or not',
		(width, height) => {
			const { layout } = shapeFor(width, height);
			expect(layout).toBe('phone');
			expect(afterGamePlace(layout, true, true)).toBe('top');
			expect(afterGamePlace(layout, true, false)).toBe('top');
		},
	);

	it('stays at the top with the interface at 200%, laid out as a phone’s', () => {
		const { layout } = shapeFor(1920, 1080, true, 2);
		expect(afterGamePlace(layout, true, false)).toBe('top');
	});

	it('stays at the top in the plaza, away from any table', () => {
		expect(afterGamePlace('computer', false, true)).toBe('top');
		expect(afterGamePlace('computer', false, false)).toBe('top');
		expect(afterGamePlace('phone', false, true)).toBe('top');
	});
});
