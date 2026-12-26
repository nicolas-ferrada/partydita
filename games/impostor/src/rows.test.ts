// How many players go one to a row on a phone, and from how many on they go two.
import { describe, expect, it } from 'vitest';
import { crowded } from './rows';

describe('crowded', () => {
	it('keeps up to four one to a row, and puts more two to a row', () => {
		expect([3, 4].map(crowded)).toEqual([false, false]);
		expect([5, 9, 12].map(crowded)).toEqual([true, true, true]);
	});
});
