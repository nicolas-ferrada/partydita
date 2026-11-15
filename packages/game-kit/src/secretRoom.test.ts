import { describe, expect, it } from 'vitest';
import { placeOf, roomUnder } from './secretRoom';
import { CARD_GAP } from './secretSpot';

describe('roomUnder', () => {
	// A phone's place under the strip, 390×479: the header over the part that scrolls, which reaches
	// the place's foot.
	const body = { left: 0, top: 124, width: 390, height: 355 };
	const card = { width: 180, height: 99 };

	it('leaves as much room as the card is tall, with its gaps, where it first sits over the foot', () => {
		const first = { left: 202, top: 479 - CARD_GAP - 99, ...card };
		expect(roomUnder(first, body)).toBe(99 + 2 * CARD_GAP);
	});

	it('leaves room from the card’s top to the foot, wherever over the foot it sits', () => {
		expect(roomUnder({ left: 8, top: 300, ...card }, body)).toBe(479 - 300 + CARD_GAP);
		expect(roomUnder({ left: 300, top: 479 - 40, ...card }, body)).toBe(40 + CARD_GAP);
	});

	it('leaves none where the card sits higher, clear of the foot', () => {
		expect(roomUnder({ left: 202, top: 479 - 2 * 99, ...card }, body)).toBe(0);
		expect(roomUnder({ left: 202, top: 130, ...card }, body)).toBe(0);
	});

	it('leaves none where the card sits beside the part, as over the plaza on a computer', () => {
		const wide = { left: 424, top: 160, width: 560, height: 616 };
		expect(roomUnder({ left: 8, top: 776 - 132, width: 240, height: 132 }, wide)).toBe(0);
		expect(roomUnder({ left: 424 + 560, top: 776 - 132, width: 240, height: 132 }, wide)).toBe(0);
		expect(roomUnder({ left: 400, top: 776 - 132, width: 240, height: 132 }, wide)).toBe(
			132 + CARD_GAP,
		);
	});

	it('leaves none where the card sits under the part, as over a foot fixed under it', () => {
		const over = { left: 0, top: 124, width: 390, height: 255 };
		expect(roomUnder({ left: 202, top: 380, ...card }, over)).toBe(0);
	});

	it('never leaves more than the part is tall', () => {
		const short = { left: 0, top: 40, width: 390, height: 60 };
		expect(roomUnder({ left: 202, top: 20, ...card }, short)).toBe(60);
	});

	it('leaves whole pixels', () => {
		expect(roomUnder({ left: 202, top: 380.4, ...card }, body)).toBe(Math.ceil(479 - 380.4) + 8);
	});
});

describe('placeOf', () => {
	// A computer's place 1440×900: under a header 150 px tall, a phase 200 px tall in the middle of the
	// 750 px left.
	const middle = { left: 352, top: 425, width: 736, height: 200 };
	const between = { top: 150, bottom: 900 };

	it('is the part itself where it fills the height, as on a phone', () => {
		expect(placeOf(middle, null)).toEqual(middle);
	});

	it('is the place the part would take filling the height, where it sits in the middle', () => {
		expect(placeOf(middle, between)).toEqual({ left: 352, top: 150, width: 736, height: 750 });
	});

	it('stays put as the room the card asks grows the part and moves it', () => {
		const grown = { ...middle, top: 425 - 30, height: 200 + 60 };
		expect(placeOf(grown, between)).toEqual(placeOf(middle, between));
	});

	it('leaves the same room under a part in the middle as under the part filling the height', () => {
		const card = { left: 800, top: 900 - 8 - 132, width: 240, height: 132 };
		const filling = { left: 352, top: 150, width: 736, height: 750 };
		expect(roomUnder(card, placeOf(middle, between))).toBe(roomUnder(card, filling));
	});
});
