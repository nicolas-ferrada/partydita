import { COLUMN_WIDTH, WIDE_COLUMN_WIDTH } from '@partydita/game-kit/column';
import { describe, expect, it } from 'vitest';
import {
	centersGame,
	followCentered,
	GAME_MAX,
	GAME_SHARE,
	gameWidth,
	TABLE_SPACE,
	type Layout,
} from './centered';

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

describe('gameWidth', () => {
	it('takes about 60% of a wide screen, with the plaza on both sides', () => {
		expect(gameWidth(1920)).toBe(1152);
		expect(gameWidth(1600)).toBe(960);
		expect(gameWidth(2000)).toBe(1200);
	});

	it('grows no wider than its widest column with room around it', () => {
		expect(gameWidth(2560)).toBe(GAME_MAX);
		expect(gameWidth(3840)).toBe(GAME_MAX);
		expect(GAME_MAX).toBeGreaterThan(WIDE_COLUMN_WIDTH);
	});

	it('gives up width first where 60% would leave a side too narrow for the table', () => {
		expect(gameWidth(1280)).toBe(1280 - 2 * TABLE_SPACE);
		expect(gameWidth(1366)).toBe(1366 - 2 * TABLE_SPACE);
		expect(gameWidth(1440)).toBe(1440 - 2 * TABLE_SPACE);
	});

	it('is the column where the game starts going centered, and never narrower', () => {
		const from = COLUMN_WIDTH + 2 * TABLE_SPACE;
		expect(gameWidth(from)).toBe(COLUMN_WIDTH);
		for (let width = from; width <= 3840; width++)
			expect(gameWidth(width)).toBeGreaterThanOrEqual(COLUMN_WIDTH);
	});

	it('leaves each side room for the table, in whole pixels, and follows the page', () => {
		const from = COLUMN_WIDTH + 2 * TABLE_SPACE;
		let before = TABLE_SPACE;
		for (let width = from; width <= 3840; width++) {
			const game = gameWidth(width);
			const side = (width - game) / 2;
			expect(Number.isInteger(side), `${width}`).toBe(true);
			expect(side, `${width}`).toBeGreaterThanOrEqual(TABLE_SPACE);
			expect(game, `${width}`).toBeLessThanOrEqual(GAME_MAX + 1);
			// Its share, to a pixel each side, wherever that leaves the sides their room.
			if (width * GAME_SHARE <= Math.min(width - 2 * TABLE_SPACE, GAME_MAX))
				expect(Math.abs(game - width * GAME_SHARE), `${width}`).toBeLessThan(2);
			// A page a pixel wider moves each of the game's edges a pixel at most, the right one on
			// with the page, so that resizing never jumps.
			expect(side - before, `${width}`).toBeGreaterThanOrEqual(0);
			expect(side - before, `${width}`).toBeLessThanOrEqual(1);
			before = side;
		}
	});
});

describe('followCentered', () => {
	it('says where the game goes for the page as it starts, and how wide', () => {
		expect(setUp(1440, 900).layout.layout).toEqual({ centered: true, width: 840 });
		expect(setUp(1920, 1080).layout.layout).toEqual({ centered: true, width: 1152 });
		expect(setUp(390, 844).layout.layout).toEqual({ centered: false, width: COLUMN_WIDTH });
	});

	it('tells each change as the page is resized, and nothing else', () => {
		const { layout, resize } = setUp(1280, 720);
		const told: Layout[] = [];
		layout.subscribe((now) => told.push(now));
		// Taller only, and still centered at the same width.
		resize({ width: 1280, height: 800 });
		resize({ width: 1440, height: 800 });
		resize({ width: 1200, height: 700 });
		resize({ width: 1000, height: 700 });
		// Narrower and still on top, at the column's width.
		resize({ width: 900, height: 700 });
		resize({ width: 1920, height: 1080 });
		// A tablet turned to portrait, and back.
		resize({ width: 800, height: 1280 });
		resize({ width: 1280, height: 800 });
		expect(told).toEqual([
			{ centered: true, width: 680 },
			{ centered: true, width: 840 },
			{ centered: true, width: 600 },
			{ centered: false, width: COLUMN_WIDTH },
			{ centered: true, width: 1152 },
			{ centered: false, width: COLUMN_WIDTH },
			{ centered: true, width: 680 },
		]);
		expect(layout.layout).toEqual({ centered: true, width: 680 });
	});

	it('stops telling a subscriber that unsubscribed', () => {
		const { layout, resize } = setUp(1280, 720);
		const told: Layout[] = [];
		const stop = layout.subscribe((now) => told.push(now));
		stop();
		resize({ width: 800, height: 700 });
		expect(told).toEqual([{ centered: true, width: 680 }]);
	});
});
