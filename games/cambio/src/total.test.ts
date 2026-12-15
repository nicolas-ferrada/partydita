import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	DANI,
	NEXT_BLOCK,
	PLAYED,
	VIEWS,
	ZAPPING_PLAYED,
	ZAPPING_VIEWS,
} from './fixtures';
import { FLY_SHARE, PAY_MS, paidAt, totalsOf } from './total';

describe('totalsOf', () => {
	it('adds each one’s points in the blocks over and in this one’s microgames so far', () => {
		// Ana: 4 in the first block, 2 in this one's first microgame.
		expect(totalsOf(VIEWS.playing, null, BETO)).toEqual({
			[ANA]: 6,
			[BETO]: 2,
			[CARO]: 1,
			[DANI]: 0,
		});
	});

	it('takes the player’s own points first from their private view, this block’s only', () => {
		const own = { block: 2, results: [{ ok: true, precision: 900, extra: 3 }, null, null, null] };
		expect(totalsOf(VIEWS.playing, own, BETO)[BETO]).toBe(5);
		// Another player's are never read from it.
		expect(totalsOf(VIEWS.playing, own, CARO)[BETO]).toBe(2);
		// Nor another block's.
		expect(totalsOf(VIEWS.playing, { ...own, block: 1 }, BETO)[BETO]).toBe(2);
		// What the public view says wins.
		const said = {
			...VIEWS.playing,
			extra: { ...VIEWS.playing.extra, [BETO]: [1, null, null, null] },
		};
		expect(totalsOf(said, own, BETO)[BETO]).toBe(3);
	});

	it('grows at each change as results come, and holds as the block closes', () => {
		const block = NEXT_BLOCK.extra;
		const steps = [
			{ ...NEXT_BLOCK, extra: block },
			{ ...NEXT_BLOCK, extra: { ...block, [ANA]: [2, null, null, null] } },
			{ ...NEXT_BLOCK, extra: { ...block, [ANA]: [2, 1, null, null] } },
			{ ...NEXT_BLOCK, extra: { ...block, [ANA]: [2, 1, 0, null] } },
		];
		const anas = steps.map((view) => totalsOf(view, null, BETO)[ANA]);
		expect(anas).toEqual([4, 6, 7, 7]);
		// The block closed: its points are the blocks over, the next block's none yet.
		const next = {
			...NEXT_BLOCK,
			block: 3,
			points: { ...NEXT_BLOCK.points, [ANA]: 4 + 2 + 1 + 0 + 2 },
			extra: block,
		};
		expect(totalsOf(next, null, BETO)[ANA]).toBe(9);
	});

	it('counts a round of the Zapping’s points, which has no blocks before it', () => {
		expect(totalsOf(ZAPPING_VIEWS.playing, null, BETO)).toEqual({
			[ANA]: 2,
			[BETO]: 0,
			[CARO]: 0,
			[DANI]: 0,
		});
		expect(totalsOf(ZAPPING_PLAYED, null, BETO)).toEqual({
			[ANA]: 3,
			[BETO]: 3,
			[CARO]: 0,
			[DANI]: 4,
		});
	});

	it('gives the block played out everyone’s points in it on top of the blocks over', () => {
		expect(totalsOf(PLAYED, null, BETO)).toEqual({ [ANA]: 8, [BETO]: 6, [CARO]: 3, [DANI]: 0 });
	});
});

describe('paidAt', () => {
	it('holds while the points fly, then counts up to the new total as they land', () => {
		const landing = PAY_MS * FLY_SHARE;
		expect(paidAt(4, 7, 0)).toBe(4);
		expect(paidAt(4, 7, landing)).toBe(4);
		const counted = [0.25, 0.5, 0.75].map((share) =>
			paidAt(4, 7, landing + (PAY_MS - landing) * share),
		);
		expect(counted).toEqual([4, 5, 6]);
		expect(paidAt(4, 7, PAY_MS)).toBe(7);
		expect(paidAt(4, 7, PAY_MS * 2)).toBe(7);
	});

	it('never counts past the new total, nor back', () => {
		for (let elapsed = 0; elapsed <= PAY_MS; elapsed += 7) {
			const shown = paidAt(2, 12, elapsed);
			expect(shown).toBeGreaterThanOrEqual(2);
			expect(shown).toBeLessThanOrEqual(12);
			expect(shown).toBeGreaterThanOrEqual(paidAt(2, 12, Math.max(0, elapsed - 7)));
		}
	});
});
