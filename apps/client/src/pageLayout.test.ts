import { COLUMN_WIDTH } from '@partydita/game-kit/column';
import { SIZE } from '@partydita/ui/theme';
import { describe, expect, it } from 'vitest';
import { COMPUTER_FROM, followLayout, layoutFor } from './pageLayout';

/** A page `width` by `height`, its layout followed, and a way to resize it. */
function setUp(width: number, height: number) {
	const viewport = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height });
	const layout = followLayout(viewport);
	const told: string[] = [];
	layout.subscribe((now) => told.push(now));
	return {
		layout,
		told,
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
		// A window resized short and wide.
		expect(layoutFor(1600, 500)).toBe('computer');
	});

	it('lays a phone out as a phone, in portrait or turned sideways', () => {
		expect(layoutFor(360, 640)).toBe('phone');
		expect(layoutFor(390, 844)).toBe('phone');
		expect(layoutFor(640, 360)).toBe('phone');
		expect(layoutFor(844, 390)).toBe('phone');
		expect(layoutFor(932, 430)).toBe('phone');
	});

	it('lays a tablet turned sideways, and a narrow window, out as a phone', () => {
		expect(layoutFor(1024, 768)).toBe('phone');
		expect(layoutFor(1000, 700)).toBe('phone');
	});

	it('lays a screen in portrait out as a phone, however wide', () => {
		expect(layoutFor(1080, 1920)).toBe('phone');
		expect(layoutFor(1600, 2560)).toBe('phone');
		// A square page is in portrait, as CSS has it.
		expect(layoutFor(1400, 1400)).toBe('phone');
	});

	it('takes a computer’s from the column, a game’s column and the gaps around them, and not under', () => {
		const gap = SIZE.inset.computer;
		expect(COMPUTER_FROM).toBe(SIZE.plazaColumn + gap + (COLUMN_WIDTH + gap) + gap);
		expect(COMPUTER_FROM).toBe(1032);
		expect(layoutFor(COMPUTER_FROM, 700)).toBe('computer');
		expect(layoutFor(COMPUTER_FROM - 1, 700)).toBe('phone');
	});
});

describe('followLayout', () => {
	it('tells a computer’s layout at once on a computer’s screen, and a phone’s elsewhere', () => {
		expect(setUp(1280, 800).told).toEqual(['computer']);
		expect(setUp(390, 844).told).toEqual(['phone']);
		expect(setUp(1024, 768).told).toEqual(['phone']);
	});

	it('tells it again only as it changes, not as a wide page resizes', () => {
		const { layout, told, resize } = setUp(1280, 800);
		resize(1440, 900);
		resize(1600, 900);
		expect(told).toEqual(['computer']);
		resize(1000, 900);
		resize(700, 900);
		expect(told).toEqual(['computer', 'phone']);
		expect(layout.current).toBe('phone');
		resize(1920, 1080);
		expect(told).toEqual(['computer', 'phone', 'computer']);
		expect(layout.current).toBe('computer');
	});

	it('stops telling a subscriber that let go', () => {
		const viewport = Object.assign(new EventTarget(), { innerWidth: 1280, innerHeight: 800 });
		const layout = followLayout(viewport);
		const told: string[] = [];
		const stop = layout.subscribe((now) => told.push(now));
		stop();
		viewport.innerWidth = 800;
		viewport.dispatchEvent(new Event('resize'));
		expect(told).toEqual(['computer']);
	});
});
