import { describe, expect, it } from 'vitest';
import { SETTLE_MS, WINDOW_MS } from './governor';
import { createQuality, type Quality, type QualityOptions } from './quality';

const quality = (options: Partial<QualityOptions> = {}): Quality =>
	createQuality({ first: 'high', setting: 'auto', screenRatio: 3, ...options });

/** Feeds frames at `fps` for `ms` from `from`, and returns the time after the last. */
function feed(q: Quality, fps: number, ms: number, from = 0): number {
	let now = from;
	while (now < from + ms) q.frame((now += 1000 / fps));
	return now;
}

describe('the quality', () => {
	it('starts on automatic on the first tier, at its sharpest', () => {
		expect(quality().rung).toEqual({ tier: 'high', pixelRatio: 2 });
		expect(quality({ first: 'low' }).rung).toEqual({ tier: 'low', pixelRatio: 1.25 });
	});

	it('never draws sharper than the screen', () => {
		expect(quality({ screenRatio: 1 }).rung).toEqual({ tier: 'high', pixelRatio: 1 });
		expect(quality({ screenRatio: 1.5, setting: 'medium' }).rung).toEqual({
			tier: 'medium',
			pixelRatio: 1.5,
		});
	});

	it("starts on a fixed tier at that tier's sharpest, and keeps to it", () => {
		const q = quality({ setting: 'medium' });
		expect(q.rung).toEqual({ tier: 'medium', pixelRatio: 1.5 });
		feed(q, 10, 60_000);
		expect(q.rung).toEqual({ tier: 'medium', pixelRatio: 1.25 });
	});

	it("moves to a fixed tier's sharpest when the player picks it, and stays put on automatic", () => {
		const q = quality();
		feed(q, 20, 3 * (SETTLE_MS + WINDOW_MS) + 100);
		expect(q.rung).toEqual({ tier: 'medium', pixelRatio: 1.5 });
		q.set('high');
		expect(q.rung).toEqual({ tier: 'high', pixelRatio: 2 });
		q.set('low');
		expect(q.rung).toEqual({ tier: 'low', pixelRatio: 1.25 });
		q.set('auto');
		expect(q.rung).toEqual({ tier: 'low', pixelRatio: 1.25 });
	});

	it('drops to a cap at once, and stays there once it lifts until there is headroom', () => {
		const q = quality();
		q.cap('low');
		expect(q.rung).toEqual({ tier: 'low', pixelRatio: 1.25 });
		feed(q, 120, 60_000);
		expect(q.rung.tier).toBe('low');
		q.cap(null);
		expect(q.rung).toEqual({ tier: 'low', pixelRatio: 1.25 });
		feed(q, 120, 60_000, 60_000);
		expect(q.rung.tier).not.toBe('low');
	});

	it('keeps its tier on a screen of another density', () => {
		const q = quality({ setting: 'medium' });
		q.fit(1);
		expect(q.rung).toEqual({ tier: 'medium', pixelRatio: 1 });
		q.fit(3);
		expect(q.rung).toEqual({ tier: 'medium', pixelRatio: 1.25 });
	});

	it('says once that even 1× on the low tier is too slow', () => {
		const q = quality();
		let tooSlow = 0;
		let now = 0;
		while (now < 300_000) if (q.frame((now += 100)) === 'tooSlow') tooSlow++;
		expect(q.rung).toEqual({ tier: 'low', pixelRatio: 1 });
		expect(tooSlow).toBe(1);
	});

	it("doesn't say it again on another screen once it has", () => {
		const q = quality();
		let now = 0;
		while (q.frame((now += 100)) !== 'tooSlow');
		q.fit(2);
		let again = false;
		while (now < 600_000) if (q.frame((now += 100)) === 'tooSlow') again = true;
		expect(again).toBe(false);
	});
});
