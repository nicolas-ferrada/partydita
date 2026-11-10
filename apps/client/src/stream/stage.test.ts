import { describe, expect, it } from 'vitest';
import { fitStage, STAGE } from './stage';

describe('fitStage', () => {
	it('is 16:9', () => {
		expect(STAGE.width / STAGE.height).toBe(16 / 9);
	});

	it('fills a 1920×1080 source, as a dragged one on a 1080p canvas', () => {
		expect(fitStage(1920, 1080)).toEqual({ scale: 2, x: 0, y: 0 });
	});

	it('fits an 800×600 source whole, as OBS’s default, centered with room above and below', () => {
		const fit = fitStage(800, 600);
		expect(fit.scale).toBeCloseTo(800 / 960);
		expect(fit.x).toBeCloseTo(0);
		expect(fit.y).toBeCloseTo(75);
	});

	it('fits a tall source by its width, and a wide one by its height, centered', () => {
		const tall = fitStage(1080, 1920);
		expect(tall.scale).toBeCloseTo(1.125);
		expect(tall.y).toBeCloseTo((1920 - 540 * 1.125) / 2);
		const wide = fitStage(2560, 1080);
		expect(wide).toEqual({ scale: 2, x: (2560 - 1920) / 2, y: 0 });
	});

	it('draws nothing in a page with no size', () => {
		expect(fitStage(0, 0)).toEqual({ scale: 0, x: 0, y: 0 });
	});
});
