import { linkSource } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { DRAW_DEMO_SOURCE, isDrawDemo } from './address';

describe('isDrawDemo', () => {
	it('is asked for by its link source alone', () => {
		expect(isDrawDemo('draw-demo')).toBe(true);
		expect(isDrawDemo('ig')).toBe(false);
		expect(isDrawDemo(undefined)).toBe(false);
	});

	it('names a source that comes through as a link’s source is cleaned', () => {
		expect(linkSource(DRAW_DEMO_SOURCE)).toBe(DRAW_DEMO_SOURCE);
	});
});
