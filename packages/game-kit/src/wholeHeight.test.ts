import { describe, expect, it } from 'vitest';
import { wholeHeightAsks } from './wholeHeight';

describe('wholeHeightAsks', () => {
	it('holds the whole height from the first ask until it lets go', () => {
		const told: boolean[] = [];
		const ask = wholeHeightAsks((holding) => told.push(holding));
		const done = ask();
		expect(told).toEqual([true]);
		done();
		expect(told).toEqual([true, false]);
	});

	it('holds it while any piece asks, as the next phase’s comes before the last one’s goes', () => {
		const told: boolean[] = [];
		const ask = wholeHeightAsks((holding) => told.push(holding));
		const first = ask();
		const second = ask();
		first();
		expect(told).toEqual([true]);
		second();
		expect(told).toEqual([true, false]);
	});

	it('counts a piece that lets go twice once', () => {
		const told: boolean[] = [];
		const ask = wholeHeightAsks((holding) => told.push(holding));
		const first = ask();
		const second = ask();
		first();
		first();
		expect(told).toEqual([true]);
		second();
		expect(told).toEqual([true, false]);
	});
});
