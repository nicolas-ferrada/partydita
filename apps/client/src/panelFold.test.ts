import { describe, expect, it } from 'vitest';
import { createMenu } from './menu';
import { foldForShape, SHORT_LANDSCAPE, startsFolded } from './panelFold';

/** A page `width` by `height`, the panel's fold following it, and a way to resize it. */
function setUp(width: number, height: number) {
	const viewport = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height });
	const unfolded = createMenu();
	const stop = foldForShape(viewport, unfolded);
	return {
		unfolded,
		stop,
		resize(to: { width: number; height: number }) {
			viewport.innerWidth = to.width;
			viewport.innerHeight = to.height;
			viewport.dispatchEvent(new Event('resize'));
		},
	};
}

describe('startsFolded', () => {
	it('folds on a phone turned sideways', () => {
		expect(startsFolded(568, 320)).toBe(true);
		expect(startsFolded(640, 360)).toBe(true);
		expect(startsFolded(844, 390)).toBe(true);
		expect(startsFolded(932, 430)).toBe(true);
	});

	it('unfolds on a phone in portrait, however short', () => {
		expect(startsFolded(320, 568)).toBe(false);
		expect(startsFolded(360, 640)).toBe(false);
		expect(startsFolded(390, 844)).toBe(false);
		expect(startsFolded(320, 320)).toBe(false);
	});

	it('unfolds on a tablet turned sideways and on a computer', () => {
		expect(startsFolded(1024, 600)).toBe(false);
		expect(startsFolded(1280, 720)).toBe(false);
		expect(startsFolded(1440, 900)).toBe(false);
	});

	it('unfolds from the height it takes as tall enough, and folds under it', () => {
		expect(startsFolded(900, SHORT_LANDSCAPE)).toBe(false);
		expect(startsFolded(900, SHORT_LANDSCAPE - 1)).toBe(true);
	});
});

describe('foldForShape', () => {
	it('starts folded on a phone turned sideways, and unfolded in portrait or on a computer', () => {
		expect(setUp(640, 360).unfolded.open).toBe(false);
		expect(setUp(844, 390).unfolded.open).toBe(false);
		expect(setUp(390, 844).unfolded.open).toBe(true);
		expect(setUp(1440, 900).unfolded.open).toBe(true);
	});

	it('keeps the player’s fold until the screen turns, and applies the rule again as it does', () => {
		const { unfolded, resize } = setUp(390, 844);
		unfolded.setOpen(false);
		// The browser's bars come and go, and the page keeps its orientation.
		resize({ width: 390, height: 780 });
		expect(unfolded.open).toBe(false);
		resize({ width: 844, height: 390 });
		expect(unfolded.open).toBe(false);
		unfolded.setOpen(true);
		resize({ width: 844, height: 340 });
		expect(unfolded.open).toBe(true);
		resize({ width: 390, height: 844 });
		expect(unfolded.open).toBe(true);
		unfolded.setOpen(false);
		resize({ width: 844, height: 390 });
		expect(unfolded.open).toBe(false);
		unfolded.setOpen(true);
		resize({ width: 390, height: 844 });
		expect(unfolded.open).toBe(true);
	});

	it('unfolds a folded panel as the screen turns to portrait', () => {
		const { unfolded, resize } = setUp(640, 360);
		resize({ width: 360, height: 640 });
		expect(unfolded.open).toBe(true);
	});

	it('leaves the fold alone on a window resized in landscape, even across the height', () => {
		const { unfolded, resize } = setUp(1440, 900);
		unfolded.setOpen(false);
		resize({ width: 1440, height: 400 });
		expect(unfolded.open).toBe(false);
		unfolded.setOpen(true);
		resize({ width: 1440, height: 900 });
		expect(unfolded.open).toBe(true);
	});

	it('turns to a computer window’s portrait shape as a phone does', () => {
		const { unfolded, resize } = setUp(900, 400);
		expect(unfolded.open).toBe(false);
		resize({ width: 400, height: 900 });
		expect(unfolded.open).toBe(true);
	});

	it('stops following the page once stopped', () => {
		const { unfolded, stop, resize } = setUp(390, 844);
		stop();
		resize({ width: 844, height: 390 });
		expect(unfolded.open).toBe(true);
	});
});
