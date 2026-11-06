import { describe, expect, it } from 'vitest';
import { BODY_RADIUS } from './body';
import { detailFor } from './detail';

describe('detailFor', () => {
	it('draws the far set when the closest avatar is small on screen', () => {
		// The overview: about 14 m away, 44° tall, on a 900 px canvas.
		expect(detailFor(14, 44, 900)).toBe('far');
		// A phone in portrait sees the plaza from further back.
		expect(detailFor(25, 70, 844)).toBe('far');
	});

	it('draws the near set when an avatar comes close', () => {
		// A strip of the table: a few metres away.
		expect(detailFor(3, 30, 270)).toBe('near');
		expect(detailFor(6, 44, 900)).toBe('near');
	});

	it('switches where the body is 42 px in radius', () => {
		const fov = 40;
		const height = 1000;
		const distance = (BODY_RADIUS * height) / (2 * 42 * Math.tan((fov * Math.PI) / 360));
		expect(detailFor(distance * 0.99, fov, height)).toBe('near');
		expect(detailFor(distance * 1.01, fov, height)).toBe('far');
	});
});
