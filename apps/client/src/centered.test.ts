import { COLUMN_WIDTH } from '@partydita/game-kit/column';
import { describe, expect, it } from 'vitest';
import { centersGame, followCentered, TABLE_SPACE } from './centered';

/** A page `width` by `height`, followed, and a way to resize it. */
function setUp(width: number, height: number) {
	const viewport = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height });
	const layout = followCentered(viewport);
	return {
		layout,
		resize(to: { width: number; height: number }) {
			viewport.innerWidth = to.width;
			viewport.innerHeight = to.height;
			viewport.dispatchEvent(new Event('resize'));
		},
	};
}

describe('centersGame', () => {
	it('centers the game on a computer’s screen, with room for the table beside it', () => {
		expect(centersGame(1280, 720)).toBe(true);
		expect(centersGame(1280, 800)).toBe(true);
		expect(centersGame(1366, 768)).toBe(true);
		expect(centersGame(1440, 900)).toBe(true);
		expect(centersGame(1920, 1080)).toBe(true);
		expect(centersGame(2560, 1080)).toBe(true);
		// A window resized short and wide.
		expect(centersGame(1600, 500)).toBe(true);
	});

	it('keeps the strip on top of a phone, in portrait or turned sideways', () => {
		expect(centersGame(360, 640)).toBe(false);
		expect(centersGame(390, 844)).toBe(false);
		expect(centersGame(640, 360)).toBe(false);
		expect(centersGame(844, 390)).toBe(false);
		expect(centersGame(932, 430)).toBe(false);
	});

	it('keeps it on top where the spaces beside the game leave no room for the table', () => {
		// A tablet turned sideways, and a small window.
		expect(centersGame(1024, 768)).toBe(false);
		expect(centersGame(1100, 700)).toBe(false);
	});

	it('keeps it on top of a screen in portrait, however wide', () => {
		expect(centersGame(1080, 1920)).toBe(false);
		expect(centersGame(1600, 2560)).toBe(false);
		// A square page is in portrait, as CSS has it.
		expect(centersGame(1400, 1400)).toBe(false);
	});

	it('centers it from the space the table takes beside the column, and not under it', () => {
		const from = COLUMN_WIDTH + 2 * TABLE_SPACE;
		expect(centersGame(from, 600)).toBe(true);
		expect(centersGame(from - 1, 600)).toBe(false);
	});
});

describe('followCentered', () => {
	it('says where the game goes for the page as it starts', () => {
		expect(setUp(1440, 900).layout.centered).toBe(true);
		expect(setUp(390, 844).layout.centered).toBe(false);
	});

	it('tells each change as the page is resized across the rule, and nothing else', () => {
		const { layout, resize } = setUp(1280, 720);
		const told: boolean[] = [];
		layout.subscribe((centered) => told.push(centered));
		resize({ width: 1200, height: 700 });
		resize({ width: 1000, height: 700 });
		resize({ width: 900, height: 700 });
		resize({ width: 1280, height: 720 });
		// A tablet turned to portrait, and back.
		resize({ width: 800, height: 1280 });
		resize({ width: 1280, height: 800 });
		expect(told).toEqual([true, false, true, false, true]);
		expect(layout.centered).toBe(true);
	});

	it('stops telling a subscriber that unsubscribed', () => {
		const { layout, resize } = setUp(1280, 720);
		const told: boolean[] = [];
		const stop = layout.subscribe((centered) => told.push(centered));
		stop();
		resize({ width: 800, height: 700 });
		expect(told).toEqual([true]);
	});
});
