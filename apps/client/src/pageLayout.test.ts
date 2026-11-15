import { COLUMN_WIDTH } from '@partydita/game-kit/column';
import { SIZE } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import {
	BIG_LAYOUT,
	BIG_SCALE,
	COMPUTER_FROM,
	followLayout,
	layoutFor,
	shapeFor,
	type PageShape,
} from './pageLayout';

/** A page `width` by `height`, its layout followed, and a way to resize it. */
function setUp(width: number, height: number) {
	const viewport = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height });
	const layout = followLayout(viewport);
	const told: string[] = [];
	const shapes: PageShape[] = [];
	layout.subscribe((now) => {
		told.push(now.layout);
		shapes.push(now);
	});
	return {
		layout,
		told,
		shapes,
		resize(to: number, toHeight: number) {
			viewport.innerWidth = to;
			viewport.innerHeight = toHeight;
			viewport.dispatchEvent(new Event('resize'));
		},
	};
}

describe('layoutFor', () => {
	it('lays a computer’s screen out as a computer, with room for the column and the game', () => {
		expect(layoutFor(1280, 720)).toBe('computer');
		expect(layoutFor(1280, 800)).toBe('computer');
		expect(layoutFor(1366, 768)).toBe('computer');
		expect(layoutFor(1440, 900)).toBe('computer');
		expect(layoutFor(1920, 1080)).toBe('computer');
		expect(layoutFor(2560, 1440)).toBe('computer');
	});

	it('lays a Discord window on a laptop, and a tablet turned sideways, out as a computer', () => {
		expect(layoutFor(1000, 600)).toBe('computer');
		expect(layoutFor(1000, 700)).toBe('computer');
		expect(layoutFor(1024, 768)).toBe('computer');
	});

	it('lays a phone out as a phone, in portrait or turned sideways', () => {
		expect(layoutFor(360, 640)).toBe('phone');
		expect(layoutFor(390, 844)).toBe('phone');
		expect(layoutFor(640, 360)).toBe('phone');
		expect(layoutFor(844, 390)).toBe('phone');
		expect(layoutFor(932, 430)).toBe('phone');
	});

	it('lays a window too narrow or too short for a computer’s table out as a phone', () => {
		expect(layoutFor(940, 600)).toBe('phone');
		expect(layoutFor(1600, 500)).toBe('phone');
	});

	it('lays a screen in portrait out as a phone, however wide', () => {
		expect(layoutFor(1080, 1920)).toBe('phone');
		expect(layoutFor(1600, 2560)).toBe('phone');
		// A square page is in portrait, as CSS has it.
		expect(layoutFor(1400, 1400)).toBe('phone');
	});

	it('takes a computer’s from its breakpoint, both ways, and not under', () => {
		const { width, height } = COMPUTER_FROM;
		expect(layoutFor(width, height)).toBe('computer');
		expect(layoutFor(width - 1, height)).toBe('phone');
		expect(layoutFor(width, height - 1)).toBe('phone');
	});

	it('leaves a computer’s table room at its breakpoint: the narrowest column and a game’s beside it', () => {
		// The column at its narrowest, and the game's panel beside it: a game's column, with half a gap
		// of room on each side, as the panel leaves it (--kit-room), and more to spare.
		const gap = SIZE.inset.computer;
		const column = Math.max(SIZE.plazaColumn.narrow, COMPUTER_FROM.width * SIZE.plazaColumn.share);
		expect(column).toBe(SIZE.plazaColumn.narrow);
		expect(column + COLUMN_WIDTH + gap).toBeLessThan(COMPUTER_FROM.width);
	});
});

describe('shapeFor', () => {
	it('draws the interface a quarter bigger on a big computer’s screen', () => {
		expect(BIG_SCALE).toBe(1.25);
		for (const [width, height] of [
			[1600, 900],
			[1680, 1050],
			[1920, 1080],
			[1920, 937],
			[2560, 1440],
			[3840, 2160],
		] as const) {
			expect(shapeFor(width, height)).toEqual({ layout: 'computer', scale: BIG_SCALE });
		}
	});

	it('lays a 1920×1080 screen out as the design’s 1536×864', () => {
		expect(1920 / BIG_SCALE).toBe(1536);
		expect(1080 / BIG_SCALE).toBe(864);
	});

	it('grows it only where it still lays out as the size the computer’s screens are designed at', () => {
		const from = { width: BIG_LAYOUT.width * BIG_SCALE, height: BIG_LAYOUT.height * BIG_SCALE };
		expect(from).toEqual({ width: 1600, height: 900 });
		expect(shapeFor(from.width, from.height).scale).toBe(BIG_SCALE);
		expect(shapeFor(from.width - 1, from.height).scale).toBe(1);
		expect(shapeFor(from.width, from.height - 1).scale).toBe(1);
		// A wide window too short for it, as one docked under another.
		expect(shapeFor(1920, 800)).toEqual({ layout: 'computer', scale: 1 });
	});

	it('leaves it at the screen’s size where the browser doesn’t draw zoom as the standard says', () => {
		expect(shapeFor(1920, 1080, false)).toEqual({ layout: 'computer', scale: 1 });
	});

	it('leaves everything under it, and every phone’s layout, as it is', () => {
		for (const [width, height] of [
			[1280, 720],
			[1440, 900],
			[1366, 768],
			[1000, 600],
			[390, 844],
			[1080, 1920],
			[1600, 2560],
			[1600, 500],
		] as const) {
			expect(shapeFor(width, height)).toEqual({ layout: layoutFor(width, height), scale: 1 });
		}
	});
});

describe('followLayout', () => {
	it('tells a computer’s layout at once on a computer’s screen, and a phone’s elsewhere', () => {
		expect(setUp(1280, 800).told).toEqual(['computer']);
		expect(setUp(390, 844).told).toEqual(['phone']);
		expect(setUp(932, 430).told).toEqual(['phone']);
	});

	it('tells it again only as it changes, not as a wide page resizes', () => {
		const { layout, told, resize } = setUp(1280, 800);
		resize(1440, 900);
		resize(1599, 900);
		expect(told).toEqual(['computer']);
		resize(940, 900);
		resize(700, 900);
		expect(told).toEqual(['computer', 'phone']);
		expect(layout.current.layout).toBe('phone');
		resize(1280, 720);
		expect(told).toEqual(['computer', 'phone', 'computer']);
		expect(layout.current.layout).toBe('computer');
	});

	it('tells it again as the interface grows or shrinks back, and only then', () => {
		const { layout, shapes, resize } = setUp(1280, 720);
		resize(1599, 900);
		resize(1920, 1080);
		resize(2560, 1440);
		resize(1600, 899);
		resize(1440, 900);
		expect(shapes).toEqual([
			{ layout: 'computer', scale: 1 },
			{ layout: 'computer', scale: BIG_SCALE },
			{ layout: 'computer', scale: 1 },
		]);
		expect(layout.current).toEqual({ layout: 'computer', scale: 1 });
	});

	it('asks once whether the browser draws zoom as the standard says, as the page first grows', () => {
		const viewport = Object.assign(new EventTarget(), { innerWidth: 390, innerHeight: 844 });
		let asked = 0;
		const layout = followLayout(viewport, () => {
			asked += 1;
			return false;
		});
		expect(asked).toBe(0);
		Object.assign(viewport, { innerWidth: 1920, innerHeight: 1080 });
		viewport.dispatchEvent(new Event('resize'));
		Object.assign(viewport, { innerWidth: 2560, innerHeight: 1440 });
		viewport.dispatchEvent(new Event('resize'));
		expect(asked).toBe(1);
		expect(layout.current).toEqual({ layout: 'computer', scale: 1 });
	});

	it('stops telling a subscriber that let go', () => {
		const viewport = Object.assign(new EventTarget(), { innerWidth: 1280, innerHeight: 800 });
		const layout = followLayout(viewport);
		const told: string[] = [];
		const stop = layout.subscribe((now) => told.push(now.layout));
		stop();
		viewport.innerWidth = 800;
		viewport.dispatchEvent(new Event('resize'));
		expect(told).toEqual(['computer']);
	});
});
