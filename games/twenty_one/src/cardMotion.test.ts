// How a card of 21 moves, as the production client's: it flies from the deck to its place, fading
// in as it turns straight, and turns over as it becomes known. With less motion, neither.
import { describe, expect, it } from 'vitest';
import { FLIGHT_MS, FLIP_MS, flightOf, flipOf, turnsOver } from './cardMotion';

const OUT_CUBIC = 'cubic-bezier(0.215, 0.61, 0.355, 1)';

describe('a card’s flight', () => {
	const to = { x: 100, y: 300 };
	const size = { width: 60, height: 84 };

	it('flies from the deck’s top left to its place, turned half a radian, fading in, in 380 ms', () => {
		const flight = flightOf({ from: { x: 250, y: 120 }, to, size, delay: 90, still: false });
		expect(flight?.keyframes).toEqual([
			{ transform: 'translate(150px, -180px) rotate(0.5rad)', opacity: 0 },
			{ transform: 'translate(0px, 0px) rotate(0rad)', opacity: 1 },
		]);
		expect(flight?.options).toEqual({
			duration: 380,
			delay: 90,
			easing: OUT_CUBIC,
			fill: 'backwards',
		});
		expect(FLIGHT_MS).toBe(380);
	});

	it('waits unseen where it starts, and keeps nothing once it’s in', () => {
		const flight = flightOf({ from: { x: 0, y: 0 }, to, size, delay: 2070, still: false });
		expect(flight?.keyframes[0]?.opacity).toBe(0);
		expect(flight?.options.fill).toBe('backwards');
		expect(flight?.options.delay).toBe(2070);
	});

	it('flies from up and to its right, by its own size, where there’s no deck', () => {
		const flight = flightOf({ from: null, to, size, delay: 0, still: false });
		expect(flight?.keyframes[0]?.transform).toBe('translate(96px, -100.8px) rotate(0.5rad)');
	});

	it('doesn’t fly where it’s there already', () => {
		expect(flightOf({ from: { x: 0, y: 0 }, to, size, delay: null, still: false })).toBeNull();
	});

	it('doesn’t fly with less motion: it’s there', () => {
		for (const delay of [null, 0, 90, 2070]) {
			expect(flightOf({ from: { x: 0, y: 0 }, to, size, delay, still: true })).toBeNull();
			expect(flightOf({ from: null, to, size, delay, still: true })).toBeNull();
		}
	});
});

describe('a card’s flip', () => {
	it('turns a card over as it becomes known, and only then', () => {
		expect(turnsOver(null, 'AS')).toBe(true);
		expect(turnsOver('AS', 'AS')).toBe(false);
		expect(turnsOver(null, null)).toBe(false);
		expect(turnsOver('AS', null)).toBe(false);
		expect(turnsOver('AS', 'KD')).toBe(false);
	});

	it('turns the back edge on, then the face in from it, steadily, in 420 ms', () => {
		const flip = flipOf(false);
		expect(flip?.away.keyframes).toEqual([
			{ transform: 'perspective(1000px) rotateY(0deg)' },
			{ transform: 'perspective(1000px) rotateY(90deg)' },
		]);
		expect(flip?.back.keyframes).toEqual([
			{ transform: 'perspective(1000px) rotateY(90deg)' },
			{ transform: 'perspective(1000px) rotateY(0deg)' },
		]);
		for (const half of [flip?.away, flip?.back]) {
			expect(half?.options).toEqual({ duration: FLIP_MS / 2, easing: 'linear' });
		}
		expect(FLIP_MS).toBe(420);
	});

	it('doesn’t turn with less motion: the face is there', () => {
		expect(flipOf(true)).toBeNull();
	});
});
