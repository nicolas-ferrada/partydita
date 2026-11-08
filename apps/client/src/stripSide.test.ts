import { describe, expect, it } from 'vitest';
import { followStripSide, SIDE_FROM, stripOnSide } from './stripSide';

/** A page `width` by `height`, followed, and a way to resize it. */
function setUp(width: number, height: number) {
	const viewport = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height });
	const strip = followStripSide(viewport);
	return {
		strip,
		resize(to: { width: number; height: number }) {
			viewport.innerWidth = to.width;
			viewport.innerHeight = to.height;
			viewport.dispatchEvent(new Event('resize'));
		},
	};
}

describe('stripOnSide', () => {
	it('puts the strip on the side of a computer’s screen, and of a tablet turned sideways', () => {
		expect(stripOnSide(1280, 720)).toBe(true);
		expect(stripOnSide(1366, 768)).toBe(true);
		expect(stripOnSide(1440, 900)).toBe(true);
		expect(stripOnSide(1920, 1080)).toBe(true);
		expect(stripOnSide(2560, 1080)).toBe(true);
		expect(stripOnSide(1024, 768)).toBe(true);
		// A window resized short and wide.
		expect(stripOnSide(1600, 500)).toBe(true);
	});

	it('keeps it on top on a phone, in portrait or turned sideways', () => {
		expect(stripOnSide(360, 640)).toBe(false);
		expect(stripOnSide(390, 844)).toBe(false);
		expect(stripOnSide(640, 360)).toBe(false);
		expect(stripOnSide(844, 390)).toBe(false);
		expect(stripOnSide(932, 430)).toBe(false);
	});

	it('keeps it on top on a screen in portrait, however wide', () => {
		expect(stripOnSide(768, 1024)).toBe(false);
		expect(stripOnSide(1080, 1920)).toBe(false);
		// A square page is in portrait, as CSS has it.
		expect(stripOnSide(1000, 1000)).toBe(false);
	});

	it('puts it on the side from the width it takes as wide enough, and on top under it', () => {
		expect(stripOnSide(SIDE_FROM, 600)).toBe(true);
		expect(stripOnSide(SIDE_FROM - 1, 600)).toBe(false);
	});
});

describe('followStripSide', () => {
	it('says where the strip goes for the page as it starts', () => {
		expect(setUp(1440, 900).strip.side).toBe(true);
		expect(setUp(390, 844).strip.side).toBe(false);
	});

	it('tells each change as the page is resized across the rule, and nothing else', () => {
		const { strip, resize } = setUp(1280, 720);
		const told: boolean[] = [];
		strip.subscribe((side) => told.push(side));
		resize({ width: 1200, height: 700 });
		resize({ width: 900, height: 700 });
		resize({ width: 800, height: 700 });
		resize({ width: 1280, height: 720 });
		// A tablet turned to portrait, and back.
		resize({ width: 720, height: 1280 });
		resize({ width: 1280, height: 720 });
		expect(told).toEqual([true, false, true, false, true]);
		expect(strip.side).toBe(true);
	});

	it('stops telling a subscriber that unsubscribed', () => {
		const { strip, resize } = setUp(1280, 720);
		const told: boolean[] = [];
		const stop = strip.subscribe((side) => told.push(side));
		stop();
		resize({ width: 800, height: 700 });
		expect(told).toEqual([true]);
	});
});
