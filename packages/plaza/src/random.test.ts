import { describe, expect, it } from 'vitest';
import { between, createRandom, pick, seedFrom } from './random';

describe('seedFrom', () => {
	it('gives the same text the same seed, and other texts others', () => {
		expect(seedFrom('test-1')).toBe(seedFrom('test-1'));
		expect(seedFrom('test-1')).not.toBe(seedFrom('test-2'));
		expect(seedFrom('')).not.toBe(seedFrom('a'));
	});

	it('gives a whole number that fits a seed', () => {
		for (const text of ['', 'a', 'ñandú', '5b0f3c2e-8d1a-4c6b-9e7f-1a2b3c4d5e6f']) {
			const seed = seedFrom(text);
			expect(Number.isInteger(seed)).toBe(true);
			expect(seed).toBeGreaterThanOrEqual(0);
			expect(seed).toBeLessThan(2 ** 32);
		}
	});
});

describe('createRandom', () => {
	it('gives the same sequence for the same seed', () => {
		const a = createRandom(7);
		const b = createRandom(7);
		for (let i = 0; i < 100; i++) expect(a()).toBe(b());
	});

	it('gives another sequence for another seed', () => {
		const a = createRandom(7);
		const b = createRandom(8);
		const same = Array.from({ length: 20 }, () => a() === b()).filter(Boolean).length;
		expect(same).toBeLessThan(3);
	});

	it('stays in [0, 1) and spreads over it', () => {
		const random = createRandom(1);
		const buckets = new Array<number>(10).fill(0);
		for (let i = 0; i < 10_000; i++) {
			const value = random();
			expect(value).toBeGreaterThanOrEqual(0);
			expect(value).toBeLessThan(1);
			const bucket = Math.floor(value * 10);
			buckets[bucket] = (buckets[bucket] ?? 0) + 1;
		}
		for (const count of buckets) expect(count).toBeGreaterThan(800);
	});
});

describe('between and pick', () => {
	it('keeps between in its range', () => {
		const random = createRandom(3);
		for (let i = 0; i < 1000; i++) {
			const value = between(random, -2, 5);
			expect(value).toBeGreaterThanOrEqual(-2);
			expect(value).toBeLessThan(5);
		}
	});

	it('picks every item sooner or later, and nothing else', () => {
		const random = createRandom(4);
		const seen = new Set<string>();
		for (let i = 0; i < 200; i++) seen.add(pick(random, ['a', 'b', 'c']));
		expect([...seen].sort()).toEqual(['a', 'b', 'c']);
	});

	it('refuses to pick from nothing', () => {
		expect(() => pick(createRandom(1), [])).toThrow();
	});
});
