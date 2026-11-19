import { describe, expect, it } from 'vitest';
import { MARGIN_MS, SHORTEST_MS } from './moment';
import { stuntUntil } from './stuntUntil';

describe('stuntUntil', () => {
	it('gives a stunt with no deadline no end of its own, so that it plays as long as a reaction', () => {
		expect(stuntUntil(null)).toBeUndefined();
	});

	it('has it over by the deadline, less a moment’s margin, in seconds', () => {
		expect(stuntUntil(6_000)).toBeCloseTo((6_000 - MARGIN_MS) / 1000, 9);
		expect(stuntUntil(MARGIN_MS + SHORTEST_MS)).toBeCloseTo(SHORTEST_MS / 1000, 9);
	});

	it('plays none with less left than a moment’s words need, or with the deadline past', () => {
		expect(stuntUntil(MARGIN_MS + SHORTEST_MS - 1)).toBeNull();
		expect(stuntUntil(0)).toBeNull();
		expect(stuntUntil(-3_000)).toBeNull();
	});
});
