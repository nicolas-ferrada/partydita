import { COLUMN_WIDTH } from '@partydita/game-kit/column';
import { SIZE } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import {
	COMPUTER_FROM,
	followLayout,
	GROWS_PAST,
	layoutFor,
	LEAST_LAID_OUT,
	MOST_SCALE,
	shapeFor,
	SHORT_AT,
	SHORT_GAME,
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
	const scaleOf = (width: number, height: number) => shapeFor(width, height).scale;

	it('draws the interface as the size it grows past, scaled to a bigger computer’s screen', () => {
		expect(GROWS_PAST).toEqual({ width: 1440, height: 810 });
		expect(scaleOf(1536, 864)).toBe(1.066);
		expect(scaleOf(1600, 900)).toBe(1.111);
		expect(scaleOf(1920, 1080)).toBe(1.333);
		expect(scaleOf(2560, 1440)).toBe(1.777);
		expect(scaleOf(3840, 2160)).toBe(2.666);
	});

	it('draws it a ninth smaller than the screens’ own 1280×720 scaled to the page would', () => {
		for (const [width, height] of [
			[1920, 1080],
			[2560, 1440],
			[3840, 2160],
		] as const) {
			const designed = Math.min(width / 1280, height / 720);
			expect(scaleOf(width, height)).toBeCloseTo((designed * 1280) / 1440, 2);
		}
	});

	it('fits the page’s shorter side, so that what it lays out shows whole', () => {
		// A maximized browser on a 1920×1080 screen, its tabs and bar over the page.
		expect(scaleOf(1920, 937)).toBe(1.156);
		// A wide window, as one docked under another, and a tall one.
		expect(scaleOf(1920, 900)).toBe(1.111);
		expect(scaleOf(1640, 1080)).toBe(1.138);
		expect(scaleOf(1600, 1080)).toBe(1.111);
	});

	it('never lays the page out smaller than the size it grows past', () => {
		for (const [width, height] of [
			[1440, 900],
			[1536, 864],
			[1640, 1080],
			[1706, 960],
			[1920, 937],
			[1920, 1080],
			[2560, 1080],
			[2560, 1440],
			[3000, 1700],
		] as const) {
			const scale = scaleOf(width, height);
			expect(width / scale).toBeGreaterThanOrEqual(GROWS_PAST.width);
			expect(height / scale).toBeGreaterThanOrEqual(GROWS_PAST.height);
			expect(
				Math.min(width / scale - GROWS_PAST.width, height / scale - GROWS_PAST.height),
			).toBeLessThan(2);
		}
	});

	it('lays a 1920×1080 screen out as the size it grows past, to the pixel', () => {
		expect(Math.round(1920 / scaleOf(1920, 1080))).toBe(1440);
		expect(Math.round(1080 / scaleOf(1920, 1080))).toBe(810);
	});

	it('grows it no more than on a 3840×2160 screen', () => {
		expect(MOST_SCALE).toBeCloseTo(2.667, 3);
		expect(scaleOf(5120, 2880)).toBe(scaleOf(3840, 2160));
		expect(scaleOf(7680, 4320)).toBe(scaleOf(3840, 2160));
	});

	it('leaves it at the screen’s size where the browser doesn’t draw zoom as the standard says', () => {
		expect(shapeFor(1920, 1080, false)).toEqual({
			layout: 'computer',
			scale: 1,
			short: [],
			sideways: false,
		});
		expect(shapeFor(1920, 1080, false, 2)).toEqual({
			layout: 'computer',
			scale: 1,
			short: [],
			sideways: false,
		});
	});

	it('leaves a page up to the size it grows past either way, and every phone’s layout, as it is', () => {
		for (const [width, height] of [
			[1440, 810],
			[1366, 768],
			[1280, 720],
			[1440, 1000],
			[1920, 810],
			[1439, 1080],
			[2560, 809],
			[1000, 600],
			[390, 844],
			[1080, 1920],
			[1600, 2560],
			[1600, 500],
		] as const) {
			expect(shapeFor(width, height)).toMatchObject({ layout: layoutFor(width, height), scale: 1 });
		}
	});
});

describe('shapeFor, with the interface made bigger', () => {
	const shapeAt = (width: number, height: number, size: number) =>
		shapeFor(width, height, true, size);
	/** The size the page lays out at, in its own pixels. */
	const laidOut = ({ scale }: PageShape, width: number, height: number) => ({
		width: Math.round(width / scale),
		height: Math.round(height / scale),
	});

	it('grows it over its own scale, which the browser’s zoom on a big screen can’t', () => {
		expect(shapeAt(1920, 1080, 1.25)).toMatchObject({ layout: 'computer', scale: 1.666 });
		expect(shapeAt(2560, 1440, 1.25)).toMatchObject({ layout: 'computer', scale: 2.222 });
		expect(shapeAt(1280, 720, 1.25)).toMatchObject({ layout: 'computer', scale: 1.25 });
	});

	it('makes the text twice its own size on a 1920×1080 screen, laid out as its own at 200% zoom', () => {
		const shape = shapeAt(1920, 1080, 2);
		expect(shape.scale).toBe(2 * shapeFor(1920, 1080).scale);
		expect(shape.scale).toBe(2.666);
		expect(shape.layout).toBe('phone');
		expect(laidOut(shape, 1920, 1080)).toEqual({ width: 720, height: 405 });
	});

	it('lays the page out as a phone’s once a computer’s no longer fits it', () => {
		// At 1920×1080, past 1.5 times, the page lays out under a computer's least width.
		expect(shapeAt(1920, 1080, 1.5)).toMatchObject({ layout: 'computer', scale: 2 });
		expect(laidOut(shapeAt(1920, 1080, 1.5), 1920, 1080)).toEqual({ width: 960, height: 540 });
		expect(shapeAt(1920, 1080, 1.75)).toMatchObject({ layout: 'phone', scale: 2.333 });
		expect(shapeAt(1000, 600, 1.25)).toMatchObject({ layout: 'phone', scale: 1.25 });
	});

	it('grows a phone’s too, as far as the page still lays out as big as the least it’s made for', () => {
		expect(LEAST_LAID_OUT).toEqual({ width: 320, height: 360 });
		expect(shapeAt(390, 844, 1.25)).toMatchObject({ layout: 'phone', scale: 1.218 });
		expect(shapeAt(390, 844, 2)).toMatchObject({ layout: 'phone', scale: 1.218 });
		expect(laidOut(shapeAt(360, 640, 2), 360, 640)).toEqual({ width: 320, height: 569 });
		expect(laidOut(shapeAt(844, 390, 2), 844, 390)).toEqual({ width: 779, height: 360 });
	});

	it('never lays the page out under that least, nor shrinks one already under it', () => {
		for (const [width, height] of [
			[1920, 1080],
			[1280, 720],
			[1000, 600],
			[960, 520],
			[390, 844],
			[360, 640],
			[844, 390],
			[3840, 2160],
		] as const) {
			const { scale } = shapeAt(width, height, 2);
			expect(width / scale).toBeGreaterThanOrEqual(LEAST_LAID_OUT.width);
			expect(height / scale).toBeGreaterThanOrEqual(LEAST_LAID_OUT.height);
		}
		expect(shapeAt(300, 500, 2).scale).toBe(1);
		expect(shapeAt(640, 300, 1.5).scale).toBe(1);
	});

	it('changes nothing at its own size', () => {
		for (const [width, height] of [
			[1920, 1080],
			[1366, 768],
			[1000, 600],
			[390, 844],
			[7680, 4320],
		] as const) {
			expect(shapeAt(width, height, 1)).toEqual(shapeFor(width, height));
		}
	});
});

describe('shapeFor, a short page', () => {
	it('says each height a page is at or under, laid out, from the tallest', () => {
		expect(SHORT_AT).toEqual([700, 600, 500]);
		expect(shapeFor(1280, 720).short).toEqual([]);
		expect(shapeFor(390, 844).short).toEqual([]);
		expect(shapeFor(1000, 700).short).toEqual([700]);
		expect(shapeFor(360, 640).short).toEqual([700]);
		expect(shapeFor(1000, 600).short).toEqual([700, 600]);
		expect(shapeFor(320, 568).short).toEqual([700, 600]);
		expect(shapeFor(1000, 501).short).toEqual([700, 600]);
		expect(shapeFor(844, 500).short).toEqual([700, 600, 500]);
		expect(shapeFor(844, 390).short).toEqual([700, 600, 500]);
	});

	it('measures the page as the interface lays out, not the screen it draws on', () => {
		// A big screen lays out at 810 px or more.
		expect(shapeFor(1920, 1080).short).toEqual([]);
		expect(shapeFor(3840, 2160).short).toEqual([]);
		// Made bigger, it lays out as a shorter page would.
		expect(shapeFor(1920, 1080, true, 1.25).short).toEqual([700]);
		expect(shapeFor(1920, 1080, true, 2).short).toEqual([700, 600, 500]);
	});
});

describe('a page short for a game', () => {
	const isShort = (width: number, height: number): boolean =>
		shapeFor(width, height).short.includes(SHORT_GAME);

	it('is an iPhone SE’s in Safari, or a bigger one’s with the screen’s larger text', () => {
		expect(isShort(375, 553)).toBe(true);
		expect(isShort(320, 513)).toBe(true);
	});

	it('is not any other iPhone’s, whose plaza keeps its band', () => {
		expect(isShort(375, 602)).toBe(false);
		expect(isShort(390, 664)).toBe(false);
	});
});

describe('a phone turned sideways', () => {
	const sideways = (width: number, height: number, size = 1): boolean =>
		shapeFor(width, height, true, size).sideways;

	it('is one low and wide, in the browser with its bars or without them', () => {
		expect(sideways(568, 232)).toBe(true);
		expect(sideways(656, 309)).toBe(true);
		expect(sideways(667, 331)).toBe(true);
		expect(sideways(750, 342)).toBe(true);
		expect(sideways(932, 430)).toBe(true);
	});

	it('is not one held upright, however little its keyboard leaves of the page', () => {
		expect(sideways(348, 671)).toBe(false);
		expect(sideways(430, 932)).toBe(false);
		expect(sideways(348, 300)).toBe(false);
		expect(sideways(430, 340)).toBe(false);
	});

	it('is not a tablet, nor a computer’s window, unless zoomed in to a phone’s size', () => {
		expect(sideways(800, 600)).toBe(false);
		expect(sideways(1024, 768)).toBe(false);
		expect(sideways(1280, 720)).toBe(false);
		expect(sideways(1280, 720, 2)).toBe(true);
		expect(sideways(640, 360)).toBe(true);
	});

	it('is told as the phone turns', () => {
		const { shapes, resize } = setUp(348, 671);
		resize(656, 309);
		resize(348, 671);
		expect(shapes.map((shape) => shape.sideways)).toEqual([false, true, false]);
	});
});

describe('followLayout', () => {
	it('tells a computer’s layout at once on a computer’s screen, and a phone’s elsewhere', () => {
		expect(setUp(1280, 800).told).toEqual(['computer']);
		expect(setUp(390, 844).told).toEqual(['phone']);
		expect(setUp(932, 430).told).toEqual(['phone']);
	});

	it('tells it again only as it changes, not as a page resizes within it', () => {
		const { layout, told, resize } = setUp(1280, 800);
		resize(1280, 900);
		resize(1280, 1000);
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
		resize(1920, 1080);
		resize(2400, 1080);
		resize(2560, 1440);
		resize(1280, 1000);
		expect(shapes).toEqual([
			{ layout: 'computer', scale: 1, short: [], sideways: false },
			{ layout: 'computer', scale: 1.333, short: [], sideways: false },
			{ layout: 'computer', scale: 1.777, short: [], sideways: false },
			{ layout: 'computer', scale: 1, short: [], sideways: false },
		]);
		expect(layout.current).toEqual({ layout: 'computer', scale: 1, short: [], sideways: false });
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
		expect(layout.current).toEqual({ layout: 'computer', scale: 1, short: [], sideways: false });
	});

	it('tells it again as the page grows short, and only as it crosses a height', () => {
		const { shapes, resize } = setUp(1280, 800);
		resize(1280, 760);
		resize(1280, 700);
		resize(1280, 650);
		resize(1280, 520);
		resize(844, 390);
		expect(shapes.map(({ short }) => short)).toEqual([[], [700], [700, 600], [700, 600, 500]]);
	});

	it('starts at the size the player made the interface, and follows it as they change it', () => {
		const viewport = Object.assign(new EventTarget(), { innerWidth: 1920, innerHeight: 1080 });
		const layout = followLayout(viewport, () => true, 1.25);
		const shapes: PageShape[] = [];
		layout.subscribe((now) => shapes.push(now));
		layout.setSize(1.25);
		layout.setSize(2);
		layout.setSize(1);
		expect(shapes).toEqual([
			{ layout: 'computer', scale: 1.666, short: [700], sideways: false },
			{ layout: 'phone', scale: 2.666, short: [700, 600, 500], sideways: true },
			{ layout: 'computer', scale: 1.333, short: [], sideways: false },
		]);
		// And keeps it as the page resizes.
		layout.setSize(2);
		Object.assign(viewport, { innerWidth: 1280, innerHeight: 720 });
		viewport.dispatchEvent(new Event('resize'));
		expect(layout.current).toEqual({
			layout: 'phone',
			scale: 2,
			short: [700, 600, 500],
			sideways: true,
		});
	});

	it('asks whether the browser draws zoom as the standard says as the player first makes it bigger', () => {
		const viewport = Object.assign(new EventTarget(), { innerWidth: 390, innerHeight: 844 });
		let asked = 0;
		const layout = followLayout(viewport, () => {
			asked += 1;
			return false;
		});
		expect(asked).toBe(0);
		layout.setSize(1.5);
		expect(asked).toBe(1);
		expect(layout.current).toEqual({ layout: 'phone', scale: 1, short: [], sideways: false });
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
