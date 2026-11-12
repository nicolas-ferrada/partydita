import { describe, expect, it } from 'vitest';
import { followCentered } from './centered';
import { followPageLayout, layoutOf } from './pageLayout';

/** A page `width` by `height`, its layout followed, and a way to resize it. */
function setUp(width: number, height: number) {
	const viewport = Object.assign(new EventTarget(), { innerWidth: width, innerHeight: height });
	const told: string[] = [];
	followPageLayout(followCentered(viewport), (layout) => told.push(layout));
	return {
		told,
		resize(to: number, toHeight: number) {
			viewport.innerWidth = to;
			viewport.innerHeight = toHeight;
			viewport.dispatchEvent(new Event('resize'));
		},
	};
}

describe('layoutOf', () => {
	it('is a computer’s where the game goes centered, and a phone’s elsewhere', () => {
		expect(layoutOf({ centered: true })).toBe('computer');
		expect(layoutOf({ centered: false })).toBe('phone');
	});
});

describe('followPageLayout', () => {
	it('tells a computer’s layout at once where the game goes centered, and a phone’s elsewhere', () => {
		expect(setUp(1280, 800).told).toEqual(['computer']);
		expect(setUp(390, 844).told).toEqual(['phone']);
		expect(setUp(1024, 768).told).toEqual(['phone']);
	});

	it('tells it again only as it changes, not as a wide page resizes', () => {
		const { told, resize } = setUp(1280, 800);
		resize(1440, 900);
		resize(1600, 900);
		expect(told).toEqual(['computer']);
		resize(800, 900);
		resize(700, 900);
		expect(told).toEqual(['computer', 'phone']);
		resize(1920, 1080);
		expect(told).toEqual(['computer', 'phone', 'computer']);
	});
});
