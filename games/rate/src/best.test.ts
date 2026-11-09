import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { madeBest } from './best';
import { ANA, BETO, CARO, DANI } from './fixtures';

describe('madeBest', () => {
	it('is whoever scored the most in the round, a tie included', () => {
		const points = { [ANA]: 5, [BETO]: 7, [CARO]: 7, [DANI]: 1 };
		expect([ANA, BETO, CARO, DANI].filter((id) => madeBest({ points }, id))).toEqual([BETO, CARO]);
	});

	it('is nobody where nobody scored', () => {
		const points = { [ANA]: 0, [BETO]: 0 };
		expect(madeBest({ points }, ANA)).toBe(false);
		expect(madeBest({ points: {} }, ANA)).toBe(false);
	});

	it('is nobody else where the audience’s seat scored the most', () => {
		const points = { [AUDIENCE_SEAT]: 9, [BETO]: 7 };
		expect(madeBest({ points }, BETO)).toBe(false);
		expect(madeBest({ points }, AUDIENCE_SEAT)).toBe(true);
	});

	it('is never one the round’s points leave out', () => {
		expect(madeBest({ points: { [BETO]: 3 } }, 'p-zoe')).toBe(false);
	});
});
