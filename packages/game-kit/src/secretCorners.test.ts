import { describe, expect, it } from 'vitest';
import { FORGETFUL, type GameMemory } from './memory';
import {
	CARD_GAP,
	CORNER_KEY,
	CORNERS,
	FIRST_CORNER,
	cardRoom,
	cardSize,
	cornerBoxes,
	cornerIn,
	keepCorner,
	nearestCorner,
	nextCorner,
	type CardBox,
	type SecretCorner,
} from './secretCorners';

function memory(): GameMemory & { readonly kept: Map<string, string> } {
	const kept = new Map<string, string>();
	return { kept, get: (key) => kept.get(key), set: (key, value) => void kept.set(key, value) };
}

/** A box's middle. */
const middle = ({ left, top, width, height }: CardBox) => ({
	x: left + width / 2,
	y: top + height / 2,
});

describe('the corners', () => {
	it('steps through all four, clockwise from the top left, and round again', () => {
		expect(CORNERS).toEqual(['top-left', 'top-right', 'bottom-right', 'bottom-left']);
		const seen: SecretCorner[] = [];
		let corner: SecretCorner = 'top-left';
		for (let step = 0; step < 4; step += 1) {
			seen.push(corner);
			corner = nextCorner(corner);
		}
		expect(seen).toEqual(CORNERS);
		expect(corner).toBe('top-left');
	});

	it('starts at the bottom right, where a webcam usually sits', () => {
		expect(FIRST_CORNER).toBe('bottom-right');
		expect(cornerIn(memory())).toBe('bottom-right');
	});

	it('remembers the corner on the device, and reads it back', () => {
		const device = memory();
		keepCorner(device, 'top-left');
		expect(device.kept.get(CORNER_KEY)).toBe('top-left');
		expect(cornerIn(device)).toBe('top-left');
	});

	it('reads anything else kept there as the first corner, as where nothing is kept', () => {
		const device = memory();
		device.set(CORNER_KEY, 'middle');
		expect(cornerIn(device)).toBe(FIRST_CORNER);
		expect(cornerIn(FORGETFUL)).toBe(FIRST_CORNER);
	});
});

describe('cardSize', () => {
	it('is 240 by 132 on a computer’s 1440×900, with "Move" beside the card', () => {
		expect(cardSize({ width: 1440, height: 900 })).toEqual({ width: 240, height: 132 });
	});

	it('is smaller on a phone, held upright or sideways, and on a small one', () => {
		for (const viewport of [
			{ width: 390, height: 844 },
			{ width: 320, height: 568 },
			{ width: 640, height: 360 },
		]) {
			const size = cardSize(viewport);
			const at = `${viewport.width}×${viewport.height}`;
			expect(size, at).toEqual({ width: 180, height: 99 });
		}
	});

	it('is in whole pixels, a share of the screen between the two', () => {
		expect(cardSize({ width: 1200, height: 800 })).toEqual({ width: 200, height: 110 });
		const odd = cardSize({ width: 1111, height: 777 });
		expect(Number.isInteger(odd.width) && Number.isInteger(odd.height)).toBe(true);
	});

	it('keeps a short screen’s room, by its height', () => {
		expect(cardSize({ width: 1440, height: 400 }).width).toBeLessThan(240);
	});

	it('never grows past 240 by 132, however big the screen', () => {
		expect(cardSize({ width: 3840, height: 2160 })).toEqual({ width: 240, height: 132 });
	});
});

describe('cardRoom', () => {
	const card = { width: 152, height: 84 };

	it('takes the top or the foot of a place too narrow to give up a side, the card’s height and its gaps', () => {
		// A phone held upright, under the strip.
		const upright = { width: 390, height: 531 };
		expect(cardRoom(upright, card, 'top-left')).toEqual({ edge: 'top', size: 84 + 2 * CARD_GAP });
		expect(cardRoom(upright, card, 'top-right')).toEqual({ edge: 'top', size: 100 });
		expect(cardRoom(upright, card, 'bottom-right')).toEqual({ edge: 'bottom', size: 100 });
		expect(cardRoom(upright, card, 'bottom-left')).toEqual({ edge: 'bottom', size: 100 });
	});

	it('takes the side where what’s left beside it is as wide as a small phone, the card’s width and its gaps', () => {
		// A phone turned sideways, under the strip, which keeps the game its height.
		const sideways = { width: 640, height: 192 };
		expect(cardRoom(sideways, card, 'top-left')).toEqual({
			edge: 'left',
			size: 152 + 2 * CARD_GAP,
		});
		expect(cardRoom(sideways, card, 'bottom-left')).toEqual({ edge: 'left', size: 168 });
		expect(cardRoom(sideways, card, 'top-right')).toEqual({ edge: 'right', size: 168 });
		expect(cardRoom(sideways, card, 'bottom-right')).toEqual({ edge: 'right', size: 168 });
	});

	it('takes the side from 360 px left beside it', () => {
		expect(cardRoom({ width: 528, height: 900 }, card, 'top-right').edge).toBe('right');
		expect(cardRoom({ width: 527, height: 900 }, card, 'top-right').edge).toBe('top');
	});
});

describe('cornerBoxes', () => {
	const size = { width: 200, height: 110 };

	it('puts the card at the screen’s corners where the margins beside the place have room', () => {
		// The table centered on a 1440×900 screen, 300 px of plaza on each side.
		const boxes = cornerBoxes(
			{ width: 1440, height: 900 },
			{ left: 316, top: 44, width: 808, height: 812 },
			size,
		);
		expect(boxes['top-left']).toEqual({ left: 8, top: 8, ...size, overMargin: true });
		expect(boxes['top-right']).toEqual({ left: 1232, top: 8, ...size, overMargin: true });
		expect(boxes['bottom-right']).toEqual({ left: 1232, top: 782, ...size, overMargin: true });
		expect(boxes['bottom-left']).toEqual({ left: 8, top: 782, ...size, overMargin: true });
	});

	it('puts it in the place’s corners where the place takes the screen’s width', () => {
		// A phone, the game under the strip.
		const card = { width: 152, height: 84 };
		const boxes = cornerBoxes(
			{ width: 390, height: 844 },
			{ left: 0, top: 313, width: 390, height: 531 },
			card,
		);
		expect(boxes['top-left']).toEqual({ left: 8, top: 321, ...card, overMargin: false });
		expect(boxes['top-right']).toEqual({ left: 230, top: 321, ...card, overMargin: false });
		expect(boxes['bottom-right']).toEqual({ left: 230, top: 752, ...card, overMargin: false });
		expect(boxes['bottom-left']).toEqual({ left: 8, top: 752, ...card, overMargin: false });
	});

	it('takes a margin only where the card fits in it with its gap on both sides', () => {
		const viewport = { width: 1000, height: 700 };
		const fits = { left: 216, top: 0, width: 568, height: 700 };
		expect(cornerBoxes(viewport, fits, size)['top-left'].overMargin).toBe(true);
		const short = { left: 215, top: 0, width: 570, height: 700 };
		expect(cornerBoxes(viewport, short, size)['top-left'].overMargin).toBe(false);
		// Each side on its own: the place may sit off the middle.
		const offside = { left: 0, top: 0, width: 700, height: 700 };
		expect(cornerBoxes(viewport, offside, size)['top-left'].overMargin).toBe(false);
		expect(cornerBoxes(viewport, offside, size)['top-right'].overMargin).toBe(true);
	});
});

describe('nearestCorner', () => {
	const boxes = cornerBoxes(
		{ width: 390, height: 844 },
		{ left: 0, top: 313, width: 390, height: 531 },
		{ width: 152, height: 84 },
	);
	const at = (x: number, y: number): CardBox => ({
		left: x - 76,
		top: y - 42,
		width: 152,
		height: 84,
	});

	it('snaps to the corner whose spot is nearest where the card was let go', () => {
		expect(nearestCorner(at(60, 360), boxes)).toBe('top-left');
		expect(nearestCorner(at(330, 400), boxes)).toBe('top-right');
		expect(nearestCorner(at(300, 800), boxes)).toBe('bottom-right');
		expect(nearestCorner(at(50, 700), boxes)).toBe('bottom-left');
	});

	it('snaps from past the screen’s edge too', () => {
		expect(nearestCorner(at(-100, -100), boxes)).toBe('top-left');
		expect(nearestCorner(at(900, 2000), boxes)).toBe('bottom-right');
	});

	it('keeps a card let go on its own spot where it is', () => {
		for (const corner of CORNERS) {
			const { x, y } = middle(boxes[corner]);
			expect(nearestCorner(at(x, y), boxes)).toBe(corner);
		}
	});
});
