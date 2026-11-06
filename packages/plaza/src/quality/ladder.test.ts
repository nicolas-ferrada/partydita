import { describe, expect, it } from 'vitest';
import { buildLadder, firstOf, rangeOf, type Rung } from './ladder';
import { TIER_ORDER, TIERS } from './tiers';

const shown = (ladder: readonly Rung[]): string[] =>
	ladder.map(({ tier, pixelRatio }) => `${tier}@${pixelRatio}`);

describe('the tiers', () => {
	it('never draw above 2×, and only the low tier reaches 1×', () => {
		for (const tier of TIER_ORDER) {
			const { most, least } = TIERS[tier].pixelRatio;
			expect(most).toBeLessThanOrEqual(2);
			expect(least).toBeLessThanOrEqual(most);
			expect(least > 1 || tier === 'low').toBe(true);
		}
	});

	it('only ever take away, from one tier to the next', () => {
		for (let i = 1; i < TIER_ORDER.length; i++) {
			const better = TIERS[TIER_ORDER[i - 1] ?? 'high'];
			const worse = TIERS[TIER_ORDER[i] ?? 'low'];
			expect(worse.pixelRatio.most).toBeLessThanOrEqual(better.pixelRatio.most);
			expect(worse.avatars).toBeLessThanOrEqual(better.avatars);
			expect(worse.shadows && !better.shadows).toBe(false);
			expect(worse.outlines && !better.outlines).toBe(false);
		}
	});
});

describe('buildLadder', () => {
	it('on a dense phone, steps the resolution down within each tier, then the tier, with 1× last', () => {
		expect(shown(buildLadder(3))).toEqual([
			'high@2',
			'high@1.75',
			'high@1.5',
			'medium@1.5',
			'medium@1.25',
			'low@1.25',
			'low@1',
		]);
	});

	it('never draws sharper than the screen, nor repeats a rung within a tier', () => {
		expect(shown(buildLadder(1.6))).toEqual([
			'high@1.6',
			'high@1.5',
			'medium@1.5',
			'medium@1.25',
			'low@1.25',
			'low@1',
		]);
	});

	it('on a screen at 1×, steps only the tiers', () => {
		expect(shown(buildLadder(1))).toEqual(['high@1', 'medium@1', 'low@1']);
	});

	it('never draws above 2×, whatever the screen', () => {
		for (const ratio of [1, 1.25, 2, 2.625, 3, 4.25]) {
			for (const rung of buildLadder(ratio)) {
				expect(rung.pixelRatio).toBeLessThanOrEqual(Math.min(2, ratio));
			}
		}
	});
});

describe('rangeOf', () => {
	const ladder = buildLadder(3);

	it('lets automatic use every rung', () => {
		expect(rangeOf(ladder, 'auto', null)).toEqual({ top: 0, bottom: 6 });
	});

	it("holds a fixed tier to that tier's own rungs", () => {
		expect(rangeOf(ladder, 'high', null)).toEqual({ top: 0, bottom: 2 });
		expect(rangeOf(ladder, 'medium', null)).toEqual({ top: 3, bottom: 4 });
		expect(rangeOf(ladder, 'low', null)).toEqual({ top: 5, bottom: 6 });
	});

	it('keeps automatic at or below a cap', () => {
		expect(rangeOf(ladder, 'auto', 'low')).toEqual({ top: firstOf(ladder, 'low'), bottom: 6 });
	});

	it("holds the cap's tier when it's below a fixed one", () => {
		expect(rangeOf(ladder, 'high', 'low')).toEqual({ top: 5, bottom: 6 });
		expect(rangeOf(ladder, 'low', 'medium')).toEqual({ top: 5, bottom: 6 });
	});
});
