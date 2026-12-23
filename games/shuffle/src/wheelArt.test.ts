import { PALETTE } from '@partydita/game-kit/palette';
import { SHUFFLE_WHEEL } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { card } from './card';
import { ARCS, POINTER, SLICE_COLORS, slicesOf, STAND, WHEEL_RADIUS } from './wheelArt';

describe('the wheel’s slices', () => {
	it('are one for each game, from the wheel’s middle', () => {
		for (let count = 2; count <= 8; count += 1) {
			const slices = slicesOf(count);
			expect(slices, String(count)).toHaveLength(count);
			for (const slice of slices) expect(slice.d, String(count)).toMatch(/^M0,0 L/);
		}
	});

	it('have the first under the pointer, and each next one counter-clockwise from it', () => {
		const [first, second] = slicesOf(6);
		// A sixth of a turn each: the first from 30° left of the top to 30° right of it, clockwise.
		expect(first?.d).toBe('M0,0 L-18,-31.2 A36,36 0 0,1 18,-31.2 Z');
		expect(second?.d).toBe('M0,0 L-36,0 A36,36 0 0,1 -18,-31.2 Z');
	});

	it('take two halves for two games', () => {
		expect(slicesOf(2).map(({ d }) => d)).toEqual([
			'M0,0 L-36,0 A36,36 0 0,1 36,0 Z',
			'M0,0 L36,0 A36,36 0 0,1 -36,0 Z',
		]);
	});

	it('are the whole wheel for one game', () => {
		const [whole, ...more] = slicesOf(1);
		expect(more).toEqual([]);
		expect(whole?.d).toBe(
			`M0,-${WHEEL_RADIUS} A${WHEEL_RADIUS},${WHEEL_RADIUS} 0 1,1 0,${WHEEL_RADIUS} A${WHEEL_RADIUS},${WHEEL_RADIUS} 0 1,1 0,-${WHEEL_RADIUS} Z`,
		);
	});

	it('take the card’s colors round the wheel, then lilac for a seventh, teal for an eighth and blue for a ninth, in the palette', () => {
		expect(SLICE_COLORS).toEqual([
			'pink',
			'yellow',
			'mint',
			'sky',
			'orange',
			'coral',
			'lilac',
			'teal',
			'blue',
		]);
		expect(slicesOf(9).map(({ fill }) => fill)).toEqual(
			SLICE_COLORS.map((color) => PALETTE[color]),
		);
		expect(slicesOf(10).at(-1)?.fill).toBe(PALETTE.pink);
	});

	it('never put two slices of a color side by side on a wheel of every game, round its end too', () => {
		const fills = slicesOf(SHUFFLE_WHEEL.length).map(({ fill }) => fill);
		fills.forEach((fill, at) => {
			expect(fill, String(at)).not.toBe(fills[(at + 1) % fills.length]);
		});
	});
});

describe('the wheel', () => {
	/** A point moved from the wheel's middle to where the card has it, (60, 66). */
	const moved = (x: string, y: string): string => `${Number(x) + 60},${Number(y) + 66}`;
	/** A path's points moved so: its moves and lines, and where its arcs end. */
	const onCard = (d: string): string =>
		d
			.replace(/([ML])(-?[\d.]+),(-?[\d.]+)/g, (_, to: string, x: string, y: string) =>
				[to, moved(x, y)].join(''),
			)
			.replace(
				/(A[\d.]+,[\d.]+ [\d.]+ \d,\d )(-?[\d.]+),(-?[\d.]+)/g,
				(_, arc: string, x: string, y: string) => [arc, moved(x, y)].join(''),
			);

	it('is its card’s: its stand, its pointer, its rim and its arcs as it turns', () => {
		for (const shape of [STAND, POINTER, ...ARCS])
			expect(card.scene, shape).toContain(`d="${onCard(shape)}"`);
		expect(card.scene).toContain(`r="${WHEEL_RADIUS}"`);
	});
});
