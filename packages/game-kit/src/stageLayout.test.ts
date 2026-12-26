import { describe, expect, it } from 'vitest';
import { SIDE_GAP, SIDE_SLOT, stageLayout } from './stageLayout';

const room = SIDE_SLOT + SIDE_GAP;

describe('stageLayout', () => {
	it('puts the slot under the square on an upright phone, the square as wide as the place', () => {
		expect(stageLayout(390, 700, SIDE_SLOT, SIDE_GAP)).toEqual({ side: 'below', size: 390 });
	});

	it('puts the slot beside the square on a phone turned sideways, the square as tall as the place', () => {
		expect(stageLayout(844, 300, SIDE_SLOT, SIDE_GAP)).toEqual({ side: 'beside', size: 300 });
	});

	it('puts the slot beside the square on a computer', () => {
		expect(stageLayout(1000, 520, SIDE_SLOT, SIDE_GAP)).toEqual({ side: 'beside', size: 520 });
	});

	it('leaves the slot its room where the place is nearly square', () => {
		expect(stageLayout(400, 420, SIDE_SLOT, SIDE_GAP)).toEqual({
			side: 'below',
			size: 420 - room,
		});
		expect(stageLayout(620, 600, SIDE_SLOT, SIDE_GAP)).toEqual({
			side: 'beside',
			size: 620 - room,
		});
	});

	it('keeps the slot under the square on an upright phone, however little height it has', () => {
		// What an iPhone SE's page leaves a round of the Zapping, and an iPhone 16e's with Safari's
		// address bar at the bottom.
		expect(stageLayout(343, 287, SIDE_SLOT, SIDE_GAP).side).toBe('below');
		expect(stageLayout(358, 358, SIDE_SLOT, SIDE_GAP).side).toBe('below');
	});

	it('puts it beside the square on the smallest phone turned sideways', () => {
		// A 568x320 screen's, less its browser's bars and the buttons at the game's sides.
		expect(stageLayout(432, 180, SIDE_SLOT, SIDE_GAP)).toEqual({ side: 'beside', size: 180 });
	});

	it('goes beside the square in a square place', () => {
		expect(stageLayout(500, 500, SIDE_SLOT, SIDE_GAP)).toEqual({
			side: 'beside',
			size: 500 - room,
		});
	});

	it('gives the square the whole place with no slot', () => {
		expect(stageLayout(390, 700, 0, SIDE_GAP)).toEqual({ side: 'below', size: 390 });
		expect(stageLayout(844, 300, 0, SIDE_GAP)).toEqual({ side: 'beside', size: 300 });
	});

	it('draws a square in whole pixels, and none in a place with no room', () => {
		expect(stageLayout(390.6, 900, SIDE_SLOT, SIDE_GAP).size).toBe(390);
		expect(stageLayout(0, 0, SIDE_SLOT, SIDE_GAP).size).toBe(0);
		expect(stageLayout(30, 30, SIDE_SLOT, SIDE_GAP).size).toBe(0);
	});
});
