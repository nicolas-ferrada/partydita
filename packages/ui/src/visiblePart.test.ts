import { describe, expect, it } from 'vitest';
import { visiblePart } from './visiblePart';

const PAGE = 844;

describe('visiblePart', () => {
	it('says nothing while the whole page shows', () => {
		expect(visiblePart({ height: PAGE, offsetTop: 0, scale: 1 }, PAGE)).toBeUndefined();
		expect(visiblePart({ height: PAGE - 0.4, offsetTop: 0, scale: 1 }, PAGE)).toBeUndefined();
	});

	it('ends at a keyboard’s top over the page’s foot', () => {
		expect(visiblePart({ height: 544, offsetTop: 0, scale: 1 }, PAGE)).toEqual({
			foot: 544,
			height: 544,
		});
	});

	it('ends further down where the browser moved it down the page', () => {
		expect(visiblePart({ height: 544, offsetTop: 100, scale: 1 }, PAGE)).toEqual({
			foot: 644,
			height: 544,
		});
	});

	it('says nothing while the page is zoomed in', () => {
		expect(visiblePart({ height: 422, offsetTop: 200, scale: 2 }, PAGE)).toBeUndefined();
	});
});
