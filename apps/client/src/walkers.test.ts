import { describe, expect, it } from 'vitest';
import { MAX_WALKERS, walkerCount } from './walkers';

describe('walkerCount', () => {
	it('reads the number the setting asks for', () => {
		expect(walkerCount('30')).toBe(30);
		expect(walkerCount('0')).toBe(0);
	});

	it('asks for none when the setting is missing, empty or not a number', () => {
		expect(walkerCount(undefined)).toBe(0);
		expect(walkerCount('')).toBe(0);
		expect(walkerCount('lots')).toBe(0);
	});

	it('keeps the count between none and the most a plaza holds', () => {
		expect(walkerCount('-4')).toBe(0);
		expect(walkerCount('5000')).toBe(MAX_WALKERS);
	});
});
