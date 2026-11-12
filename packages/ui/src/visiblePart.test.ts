import { describe, expect, it } from 'vitest';
import { visiblePart } from './visiblePart';

describe('visiblePart', () => {
	it('is the whole page while nothing covers it', () => {
		expect(visiblePart({ height: 844, offsetTop: 0, scale: 1 })).toEqual({
			foot: 844,
			height: 844,
		});
	});

	it('ends at a keyboard’s top over the page’s foot', () => {
		expect(visiblePart({ height: 544, offsetTop: 0, scale: 1 })).toEqual({
			foot: 544,
			height: 544,
		});
	});

	it('ends further down where the browser moved it down the page', () => {
		expect(visiblePart({ height: 544, offsetTop: 100, scale: 1 })).toEqual({
			foot: 644,
			height: 544,
		});
	});

	it('says nothing while the page is zoomed in', () => {
		expect(visiblePart({ height: 422, offsetTop: 200, scale: 2 })).toBeUndefined();
	});
});
