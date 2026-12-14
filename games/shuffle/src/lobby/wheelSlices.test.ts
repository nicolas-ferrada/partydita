import { SCENE } from '@partydita/game-kit/card';
import { PALETTE } from '@partydita/game-kit/palette';
import { describe, expect, it } from 'vitest';
import { fakeScene } from '../fixtures';
import { slicesOf, WHEEL_RADIUS } from '../wheelArt';
import {
	gameSlices,
	pictureSide,
	TURN_ORIGIN,
	VIEW,
	VIEW_BOX,
	wheelBox,
	type WheelGame,
} from './wheelSlices';

/** The wheel's games, each on a card of its own color. */
const GAMES: readonly WheelGame[] = (
	[
		['impostor', 'pink'],
		['tutti_frutti', 'orange'],
		['rate', 'yellow'],
		['dilemma', 'sky'],
		['hidden_word', 'coral'],
		['quiz', 'mint'],
		['twenty_one', 'red'],
	] as const
).map(([id, color]) => ({ id, card: { color, scene: fakeScene(id) } }));

describe('the lobby’s wheel', () => {
	it('has a slice for each game, in their order, shaped as the spin’s', () => {
		const slices = gameSlices(GAMES);
		expect(slices.map(({ id }) => id)).toEqual(GAMES.map(({ id }) => id));
		expect(slices.map(({ d }) => d)).toEqual(slicesOf(GAMES.length).map(({ d }) => d));
	});

	it('fills each slice with its game’s card’s color, and carries its card’s scene', () => {
		const slices = gameSlices(GAMES);
		expect(slices.map(({ fill }) => fill)).toEqual(GAMES.map(({ card }) => PALETTE[card.color]));
		expect(slices.map(({ scene }) => scene)).toEqual(GAMES.map(({ card }) => card.scene));
	});

	it('sets each scene on its slice’s middle, its top toward the rim, a slice counter-clockwise from the one before', () => {
		// Four games: a quarter of a turn each, their pictures 18 units wide, 23.04 out from the middle,
		// each scene's square drawn from its middle.
		expect(SCENE).toBe(120);
		const [first, second] = gameSlices(GAMES.slice(0, 4));
		expect(first?.place).toBe('rotate(0) translate(0 -23.04) scale(0.15) translate(-60 -60)');
		expect(second?.place).toBe('rotate(-90) translate(0 -23.04) scale(0.15) translate(-60 -60)');
		expect(gameSlices(GAMES)[1]?.place).toMatch(/^rotate\(-51\.43\) /);
	});

	it('draws one game’s scene in its middle, the whole wheel being its slice', () => {
		const [only] = gameSlices(GAMES.slice(0, 1));
		expect(only?.place).toBe('rotate(0) translate(0 0) scale(0.3) translate(-60 -60)');
		expect(gameSlices([])).toEqual([]);
	});

	it('draws each picture as wide as its slice holds, and never past half the radius', () => {
		for (let count = 2; count <= 12; count += 1) {
			const side = pictureSide(count);
			expect(side, String(count)).toBeLessThanOrEqual(WHEEL_RADIUS / 2);
			// Its inner corners inside its slice's edges.
			const inner = WHEEL_RADIUS * 0.64 - side / 2;
			expect(side / 2, String(count)).toBeLessThanOrEqual(inner * Math.tan(Math.PI / count) + 0.01);
			// Its outer corners inside the rim.
			expect(Math.hypot(inner + side, side / 2), String(count)).toBeLessThan(WHEEL_RADIUS);
		}
		// Seven games' pictures are smaller than a few games', which are the biggest.
		expect(pictureSide(7)).toBeLessThan(pictureSide(4));
	});

	it('takes the wheel and the pointer over it in its box, turning round the wheel’s middle', () => {
		expect(VIEW_BOX).toBe('-40 -54 80 94');
		// The pointer's top, as the spin draws it, and the rim's stroke fit inside.
		expect(VIEW.y).toBeLessThan(-(WHEEL_RADIUS + 15 + 1.5));
		expect(VIEW.y + VIEW.height).toBeGreaterThan(WHEEL_RADIUS + 2);
		expect(VIEW.x).toBeLessThan(-(WHEEL_RADIUS + 2));
		expect(TURN_ORIGIN).toBe('50% 57.45%');
	});

	it('is as big as fits in its place, its shape the box’s, and nothing while its place has no size', () => {
		// A phone's narrow place: as wide as it is.
		expect(wheelBox(160, 400)).toEqual({ width: 160, height: 188 });
		// A short one: as tall as it is.
		expect(wheelBox(400, 188)).toEqual({ width: 160, height: 188 });
		expect(wheelBox(0, 0)).toEqual({ width: 0, height: 0 });
		expect(wheelBox(300, 0)).toEqual({ width: 0, height: 0 });
	});
});
