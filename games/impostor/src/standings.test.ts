import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { standingsOf } from './standings';

describe('standingsOf', () => {
	it('orders the totals as the server counts them, equal ones sharing a place', () => {
		const scores = {
			[DANI]: 3,
			[ANA]: 5,
			'p-gone': 4,
			[BETO]: 4,
			[CARO]: 5,
			[AUDIENCE_SEAT]: 1,
		};
		expect(standingsOf(scores, [ANA, BETO, CARO, DANI])).toEqual([
			{ id: ANA, total: 5, place: 1 },
			{ id: CARO, total: 5, place: 1 },
			{ id: BETO, total: 4, place: 3 },
			{ id: 'p-gone', total: 4, place: 3 },
			{ id: DANI, total: 3, place: 5 },
			{ id: AUDIENCE_SEAT, total: 1, place: 6 },
		]);
	});
});
