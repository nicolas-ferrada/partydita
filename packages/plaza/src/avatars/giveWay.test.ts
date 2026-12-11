import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import { PLAYER, walkerDesigns, type Design } from './design';
import { strolling, walkerPool } from './giveWay';

const cast = (walkers: number): Design[] => walkerDesigns(walkerPool(walkers), createRandom(3));
/** The places in the cast of those who stroll. */
const who = (strolls: readonly boolean[]): number[] => strolls.flatMap((on, i) => (on ? [i] : []));

describe('walkerPool', () => {
	it('keeps one more design than the walkers asked for, and none for none', () => {
		expect(walkerPool(6)).toBe(7);
		expect(walkerPool(29)).toBe(30);
		expect(walkerPool(0)).toBe(0);
	});
});

describe('strolling', () => {
	it('strolls the first walkers asked for with the player alone, the spare kept back', () => {
		expect(who(strolling(cast(6), 6, 0, [PLAYER]))).toEqual([0, 1, 2, 3, 4, 5]);
	});

	it('has one walker give way to each member, the last first, until none is left', () => {
		const designs = cast(6);
		const members = (n: number): Design[] => [PLAYER, ...Array.from({ length: n }, () => PLAYER)];
		expect(who(strolling(designs, 6, 1, members(1)))).toEqual([0, 1, 2, 3, 4]);
		expect(who(strolling(designs, 6, 4, members(4)))).toEqual([0, 1]);
		expect(who(strolling(designs, 6, 6, members(6)))).toEqual([]);
		expect(who(strolling(designs, 6, 11, members(11)))).toEqual([]);
	});

	it('skips a walker whose look the player or a member wears, whatever its mood or gaze', () => {
		const designs = cast(6);
		const looksLike = (i: number): Design => ({
			...designs[i]!,
			mood: 'sus',
			look: -1,
			arms: [0, 0],
		});
		// The player in the first walker's look: the spare takes its place.
		expect(who(strolling(designs, 6, 0, [looksLike(0)]))).toEqual([1, 2, 3, 4, 5, 6]);
		// Two members, one in the third walker's look: two give way, and the third is skipped.
		expect(who(strolling(designs, 6, 2, [PLAYER, looksLike(2), PLAYER]))).toEqual([0, 1, 3, 4]);
		// Everyone in a walker's look, the most there can be: as many still stroll as members allow.
		const all = [looksLike(0), looksLike(1), looksLike(2)];
		expect(who(strolling(designs, 6, 2, all))).toEqual([3, 4, 5, 6]);
	});

	it('takes a look as the same only if every piece and color is', () => {
		const designs = cast(6);
		const first = designs[0]!;
		const near: Design[] = [
			{ ...first, accent: '#000000' },
			{ ...first, color: '#000000' },
			{ ...first, accessory: null },
			{ ...first, face: first.face === 'mask' ? 'nose' : 'mask' },
		];
		for (const design of near) expect(strolling(designs, 6, 0, [design])[0]).toBe(true);
	});

	it('strolls none when none is asked for', () => {
		expect(strolling(cast(0), 0, 0, [PLAYER])).toEqual([]);
	});
});
