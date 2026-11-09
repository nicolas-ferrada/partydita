import { describe, expect, it } from 'vitest';
import { nearestTo } from './nearest';

const box = (left: number, top: number, width = 30, height = 44) => ({ left, top, width, height });

describe('the nearest box', () => {
	it('is the one whose center is nearest to where the other was', () => {
		// "Risk the word", centered over the keys, goes: the keys under its middle are nearest.
		const risk = box(130, 0, 130, 40);
		const keys = [box(0, 50), box(180, 50), box(360, 50)];
		expect(nearestTo(risk, keys)).toBe(1);
		// Cancel at the row's start, beside Send, which can't be pressed yet.
		expect(nearestTo(box(0, 0, 80, 40), keys)).toBe(0);
	});

	it('is none among none', () => {
		expect(nearestTo(box(0, 0), [])).toBe(-1);
	});
});
