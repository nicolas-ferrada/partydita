import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI } from './fixtures';
import { lineUp } from './lineUp';

describe('lineUp', () => {
	it('lines players up as the strip shows them, those it doesn’t show after', () => {
		expect(lineUp([ANA, BETO, CARO, DANI], [CARO, 'p-zoe', ANA])).toEqual([CARO, ANA, BETO, DANI]);
	});

	it('keeps them as they were while the strip doesn’t show', () => {
		expect(lineUp([ANA, BETO], [])).toEqual([ANA, BETO]);
	});
});
