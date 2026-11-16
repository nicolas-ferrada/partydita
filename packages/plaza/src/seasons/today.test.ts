import { describe, expect, it } from 'vitest';
import type { LocalTime } from './calendar';
import { SEASONS, type Season } from './seasons';
import { dressingAt } from './today';

const at = (month: number, day: number, hour = 12, minute = 0): LocalTime => ({
	month,
	day,
	hour,
	minute,
});

const kinds = (t: LocalTime): string[] =>
	dressingAt(SEASONS, t)?.pieces.map(({ piece }) => piece.kind) ?? [];

describe('dressingAt', () => {
	it('dresses the plaza for Christmas on December 20: lights, a tree and gifts', () => {
		expect(dressingAt(SEASONS, at(12, 20))?.season.id).toBe('holidays');
		expect(kinds(at(12, 20))).toEqual(['tree', 'gifts', 'lights', 'lights']);
	});

	it('leaves it as it is on November 15, and in the middle of the year', () => {
		expect(dressingAt(SEASONS, at(11, 15))).toBeNull();
		expect(dressingAt(SEASONS, at(7, 1))).toBeNull();
	});

	it('dresses it from December 1 through January 6', () => {
		expect(dressingAt(SEASONS, at(11, 30, 23, 59))).toBeNull();
		expect(kinds(at(12, 1, 0, 0))).toContain('tree');
		expect(kinds(at(1, 6, 23, 59))).toContain('tree');
		expect(dressingAt(SEASONS, at(1, 7, 0, 0))).toBeNull();
	});

	it("sets off fireworks under a night sky on New Year's Eve after dark, and past midnight", () => {
		expect(kinds(at(12, 31, 19, 59))).not.toContain('fireworks');
		expect(kinds(at(12, 31, 22))).toEqual([
			'tree',
			'gifts',
			'lights',
			'lights',
			'sky',
			'fireworks',
		]);
		expect(kinds(at(1, 1, 0, 30))).toContain('fireworks');
		expect(kinds(at(1, 1, 2))).not.toContain('fireworks');
		expect(kinds(at(12, 30, 22))).not.toContain('fireworks');
	});

	it('takes the first season a moment falls within', () => {
		const first: Season = {
			id: 'first',
			from: { month: 3, day: 1 },
			until: { month: 4, day: 1 },
			pieces: [],
		};
		const second: Season = { ...first, id: 'second' };
		expect(dressingAt([first, second], at(3, 15))?.season.id).toBe('first');
	});

	it('keeps the lowest tier to few pieces: the tree, the gifts, and the night', () => {
		const [holidays] = SEASONS;
		const low = holidays?.pieces.filter((piece) => piece.low).map(({ piece }) => piece.kind);
		expect(low).toEqual(['tree', 'gifts', 'sky', 'fireworks']);
	});
});
