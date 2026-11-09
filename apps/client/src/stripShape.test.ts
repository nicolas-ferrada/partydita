import { describe, expect, it } from 'vitest';
import { followCentered } from './centered';
import { stripShape } from './stripShape';

/** Where the game goes on a page `width` by `height`, as the client works it out. */
const layoutOf = (width: number, height: number) =>
	followCentered(Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height }))
		.layout;

describe('stripShape', () => {
	it.each([
		[1280, 720],
		[1440, 900],
		[1920, 1080],
	])(
		'leaves the strip beside the game centered on a computer at %i×%i, whether or not it needs the height',
		(width, height) => {
			const layout = layoutOf(width, height);
			expect(layout.centered).toBe(true);
			expect(stripShape(layout, true)).toEqual(stripShape(layout, false));
			expect(stripShape(layout, true)).toEqual({ kind: 'beside', column: layout.width });
		},
	);

	it.each([
		[360, 640],
		[390, 844],
		[844, 390],
		[1024, 768],
	])(
		'shrinks the strip along the top to the band at %i×%i while the game needs the height',
		(width, height) => {
			const layout = layoutOf(width, height);
			expect(layout.centered).toBe(false);
			expect(stripShape(layout, true)).toEqual({ kind: 'band' });
			expect(stripShape(layout, false)).toEqual({ kind: 'wide' });
		},
	);
});
