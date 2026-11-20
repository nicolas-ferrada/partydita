import { describe, expect, it } from 'vitest';
import { FORGETFUL, type GameMemory } from './memory';
import {
	CARD_GAP,
	NUDGE_PX,
	SPOT_KEY,
	cardArea,
	cardBox,
	cardSize,
	firstSpot,
	keepSpot,
	nudged,
	spotAt,
	spotIn,
	type CardArea,
	type CardBox,
	type CardSize,
	type CardSpot,
} from './secretSpot';

function memory(): GameMemory & { readonly kept: Map<string, string> } {
	const kept = new Map<string, string>();
	return { kept, get: (key) => kept.get(key), set: (key, value) => void kept.set(key, value) };
}

/** Whether `box` lies whole in an area `area` big, its gap kept from every edge. */
const whole = (box: CardBox, area: CardSize): boolean =>
	box.left >= CARD_GAP &&
	box.top >= CARD_GAP &&
	box.left + box.width <= area.width - CARD_GAP &&
	box.top + box.height <= area.height - CARD_GAP;

describe('the spot the device keeps', () => {
	it('is none until the player moves the card, which sits at its first spot', () => {
		expect(spotIn(memory())).toBeNull();
		expect(spotIn(FORGETFUL)).toBeNull();
	});

	it('is kept as the share across and down, and read back', () => {
		const device = memory();
		keepSpot(device, { x: 0.25, y: 0.5 });
		expect(device.kept.get(SPOT_KEY)).toBe('0.25,0.5');
		expect(spotIn(device)).toEqual({ x: 0.25, y: 0.5 });
	});

	it('is kept to a ten-thousandth', () => {
		const device = memory();
		keepSpot(device, { x: 1 / 3, y: 2 / 3 });
		expect(device.kept.get(SPOT_KEY)).toBe('0.3333,0.6667');
	});

	it('reads anything else kept there as none', () => {
		for (const kept of [
			'',
			'middle',
			'bottom-left',
			'0.5',
			'0.5,',
			',0.5',
			'0.5,2',
			'-0.1,0.5',
			'0.5,0.5,0.5',
			'NaN,0.5',
		]) {
			const device = memory();
			device.set(SPOT_KEY, kept);
			expect(spotIn(device), kept).toBeNull();
		}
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

describe('cardArea', () => {
	it('is anywhere on the screen beside a computer’s column, which the card fits in', () => {
		const screen = { width: 1440, height: 900 };
		const table = { left: 424, top: 24, width: 992, height: 852 };
		expect(cardArea(screen, table)).toEqual({
			screen,
			card: { width: 240, height: 132 },
			within: { left: 0, top: 0, ...screen },
			whole: true,
		});
	});

	it('is within the game’s place where the place takes the screen’s width, as under a phone’s strip, which reaches the screen’s foot', () => {
		const upright = cardArea(
			{ width: 390, height: 844 },
			{ left: 0, top: 313, width: 390, height: 531 },
		);
		expect(upright.whole).toBe(false);
		expect(upright.within).toEqual({ left: 0, top: 313, width: 390, height: 531 });
		// Where the place's top shows as it slides in, as the table rising from below, it's read from its
		// height.
		const sliding = cardArea(
			{ width: 640, height: 360 },
			{ left: 0, top: 528, width: 640, height: 192 },
		);
		expect(sliding.within).toEqual({ left: 0, top: 168, width: 640, height: 192 });
	});

	it('is anywhere only where a margin has room for the card and its gap on both sides', () => {
		// The card is 180 wide on this screen, and needs 196.
		const screen = { width: 1000, height: 700 };
		expect(cardArea(screen, { left: 196, top: 0, width: 608, height: 700 }).whole).toBe(true);
		expect(cardArea(screen, { left: 195, top: 0, width: 610, height: 700 }).whole).toBe(false);
		// Either side will do: the place may sit off the middle.
		expect(cardArea(screen, { left: 0, top: 0, width: 700, height: 700 }).whole).toBe(true);
	});

	it('is anywhere while no place is known', () => {
		expect(cardArea({ width: 390, height: 844 }, null).whole).toBe(true);
	});
});

describe('where the card sits on a computer', () => {
	// The game's place in its panel beside the plaza's column, 400 px wide, 24 px from it and from the
	// screen's edges.
	const area = cardArea(
		{ width: 1440, height: 900 },
		{ left: 424, top: 24, width: 992, height: 852 },
	);
	const card = { width: 240, height: 132 };

	it('sits at the bottom left at first, over the plaza beside the game, its gap from both edges', () => {
		expect(firstSpot(area)).toEqual({ x: 0, y: 1 });
		const box = cardBox(firstSpot(area), area);
		expect(box).toEqual({
			left: CARD_GAP,
			top: 900 - CARD_GAP - 132,
			...card,
		});
		// Over the column, clear of the game's panel.
		expect(box.left + box.width).toBeLessThan(400);
	});

	it('stays where it’s let go, in the middle of the screen too, never snapping to a corner', () => {
		for (const at of [
			{ left: 620, top: 395 },
			{ left: 300, top: 120 },
			{ left: 1001, top: 702 },
			{ left: CARD_GAP, top: 500 },
		]) {
			expect(cardBox(spotAt(at, area), area), JSON.stringify(at)).toEqual({ ...at, ...card });
		}
		expect(spotAt({ left: 600, top: 384 }, area)).toEqual({ x: 0.5, y: 0.5 });
	});

	it('stays whole, against the edge, where it’s let go past it', () => {
		const right = spotAt({ left: 1400, top: -60 }, area);
		expect(right).toEqual({ x: 1, y: 0 });
		expect(cardBox(right, area)).toMatchObject({ left: 1192, top: 8 });
		const left = spotAt({ left: -300, top: 2000 }, area);
		expect(left).toEqual({ x: 0, y: 1 });
		expect(cardBox(left, area)).toMatchObject({ left: 8, top: 760 });
	});

	it('keeps its part of the screen, whole, as the screen turns or resizes', () => {
		const middle = { x: 0.5, y: 0.5 };
		for (const screen of [
			{ width: 390, height: 844 },
			{ width: 640, height: 360 },
			{ width: 844, height: 390 },
			{ width: 320, height: 568 },
			{ width: 1440, height: 900 },
		]) {
			const box = cardBox(middle, cardArea(screen, null));
			const at = `${screen.width}×${screen.height}`;
			expect(whole(box, screen), at).toBe(true);
			expect(Math.abs(box.left + box.width / 2 - screen.width / 2), at).toBeLessThanOrEqual(1);
			expect(Math.abs(box.top + box.height / 2 - screen.height / 2), at).toBeLessThanOrEqual(1);
		}
	});
});

describe('where the card sits on a phone', () => {
	const screen = { width: 390, height: 844 };
	const card = { width: 180, height: 99 };
	/** The game's place under the strip, or under the slim band while the game needs the height. */
	const underStrip = cardArea(screen, { left: 0, top: 365, width: 390, height: 479 });
	const underBand = cardArea(screen, { left: 0, top: 100, width: 390, height: 744 });
	/** Where the card shows on the screen, from where it shows in the place. */
	const onScreen = (box: CardBox, area: CardArea) => ({
		left: box.left + area.within.left,
		top: box.top + area.within.top,
	});

	it('sits at the bottom right at first, its gap from the place’s edges, at the screen’s foot', () => {
		expect(firstSpot(underStrip)).toEqual({ x: 1, y: 1 });
		expect(cardBox(firstSpot(underStrip), underStrip)).toEqual({
			left: 202,
			top: 479 - 8 - 99,
			...card,
		});
		expect(onScreen(cardBox(firstSpot(underBand), underBand), underBand)).toEqual({
			left: 202,
			top: 737,
		});
	});

	it('keeps the spot on the screen, wherever the place starts', () => {
		const spot = spotAt({ left: 100, top: 300 }, underStrip);
		expect(onScreen(cardBox(spot, underStrip), underStrip)).toEqual({ left: 100, top: 665 });
		expect(onScreen(cardBox(spot, underBand), underBand)).toEqual({ left: 100, top: 665 });
	});

	it('shows just under the strip where the strip covers its spot, and goes back as the strip goes', () => {
		const high = spotAt({ left: 100, top: 40 }, underBand);
		expect(onScreen(cardBox(high, underBand), underBand)).toEqual({ left: 100, top: 140 });
		expect(cardBox(high, underStrip)).toMatchObject({ left: 100, top: CARD_GAP });
		expect(onScreen(cardBox(high, underBand), underBand)).toEqual({ left: 100, top: 140 });
	});

	it('is dragged within the place alone, whole, where the strip would cover it', () => {
		expect(cardBox(spotAt({ left: 100, top: -200 }, underStrip), underStrip)).toMatchObject({
			left: 100,
			top: CARD_GAP,
		});
		expect(spotAt({ left: 100, top: -200 }, underStrip).y).toBeCloseTo(
			(365 + CARD_GAP - CARD_GAP) / (844 - 99 - 2 * CARD_GAP),
			6,
		);
	});

	it('stays whole in a place too small for it, against its top left', () => {
		const tiny = cardArea(screen, { left: 0, top: 794, width: 390, height: 50 });
		expect(cardBox({ x: 1, y: 1 }, tiny)).toMatchObject({ left: 202, top: CARD_GAP });
		expect(cardBox({ x: 1, y: 0 }, tiny)).toMatchObject({ top: CARD_GAP });
	});
});

describe('nudged', () => {
	const area = cardArea({ width: 1440, height: 900 }, null);
	const middle = spotAt({ left: 620, top: 395 }, area);
	const at = (spot: CardSpot) => cardBox(spot, area);

	it('moves the card a small step each way', () => {
		expect(at(nudged(middle, 'left', area))).toMatchObject({ left: 620 - NUDGE_PX, top: 395 });
		expect(at(nudged(middle, 'right', area))).toMatchObject({ left: 620 + NUDGE_PX, top: 395 });
		expect(at(nudged(middle, 'up', area))).toMatchObject({ left: 620, top: 395 - NUDGE_PX });
		expect(at(nudged(middle, 'down', area))).toMatchObject({ left: 620, top: 395 + NUDGE_PX });
	});

	it('changes only the share of the way it moves', () => {
		const spot = { x: 1 / 3, y: 2 / 3 };
		expect(nudged(spot, 'left', area).y).toBe(2 / 3);
		expect(nudged(spot, 'down', area).x).toBe(1 / 3);
	});

	it('stops against the edges, the card whole', () => {
		let spot = middle;
		for (let step = 0; step < 200; step += 1) spot = nudged(spot, 'right', area);
		for (let step = 0; step < 200; step += 1) spot = nudged(spot, 'up', area);
		expect(spot).toEqual({ x: 1, y: 0 });
		expect(whole(at(spot), area.screen)).toBe(true);
	});

	it('moves from where it shows, just under a phone’s strip that covers its spot', () => {
		const phone = cardArea(
			{ width: 390, height: 844 },
			{ left: 0, top: 365, width: 390, height: 479 },
		);
		const covered = { x: 0.5, y: 0 };
		expect(cardBox(nudged(covered, 'down', phone), phone)).toMatchObject({
			top: CARD_GAP + NUDGE_PX,
		});
	});
});
