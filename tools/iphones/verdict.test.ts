import { describe, expect, it } from 'vitest';
import { problemsOf, shareOf, type Stage } from './verdict.ts';

// An iPhone 15's round of the Zapping: the square across the page, the faces in a row under it.
const RIGHT: Stage = {
	page: { width: 393, height: 659 },
	square: { left: 16, top: 218, width: 361, height: 361 },
	side: { left: 16, top: 587, width: 361, height: 44 },
};

describe('problemsOf', () => {
	it('finds nothing wrong with a square in the middle, over the faces, as big as it was', () => {
		expect(problemsOf(RIGHT, 361)).toEqual([]);
	});

	it('lets the square grow', () => {
		expect(problemsOf(RIGHT, 300)).toEqual([]);
	});

	it('finds a square pushed to one side by the faces beside it', () => {
		// An SE's, as it was before.
		const stage: Stage = {
			page: { width: 375, height: 553 },
			square: { left: 17, top: 253, width: 247, height: 247 },
			side: { left: 271, top: 253, width: 88, height: 247 },
		};
		expect(problemsOf(stage, 247)).toEqual([
			'the square is 47 px to the left',
			"the faces aren't under it",
		]);
	});

	it('finds a square that shrank', () => {
		const square = { left: 48, top: 218, width: 297, height: 297 };
		expect(problemsOf({ ...RIGHT, square }, 361)).toEqual(['the square shrank from 361 px to 297']);
	});

	it('finds what the page cuts', () => {
		const side = { ...RIGHT.side, top: 640 };
		expect(problemsOf({ ...RIGHT, side }, 361)).toEqual(['the faces go past the page']);
		const square = { left: -20, top: 200, width: 433, height: 380 };
		expect(problemsOf({ ...RIGHT, square }, 361)).toEqual(['the square goes past the page']);
	});

	it('takes what rounding moves', () => {
		const square = { ...RIGHT.square, left: 16.5, width: 360.4 };
		expect(problemsOf({ ...RIGHT, square }, 361)).toEqual([]);
	});
});

describe('shareOf', () => {
	it('is the square’s part of the page’s width', () => {
		expect(shareOf(RIGHT)).toBe(92);
	});
});
