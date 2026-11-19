// How far a ranked list has played the change it shows.
import { describe, expect, it } from 'vitest';
import { COUNT_MS } from './motion';
import { rankedMotionOf } from './rankedMotion';

describe('rankedMotionOf', () => {
	it('draws the rows where they stood before until the list starts playing', () => {
		expect(rankedMotionOf(undefined, null, false)).toEqual({ moved: false, elapsed: 0 });
	});

	it('moves the rows and counts as long as the change has played', () => {
		expect(rankedMotionOf(undefined, { change: undefined, elapsed: 0 }, false)).toEqual({
			moved: true,
			elapsed: 0,
		});
		expect(rankedMotionOf(undefined, { change: undefined, elapsed: 350 }, false)).toEqual({
			moved: true,
			elapsed: 350,
		});
	});

	it('plays a new change from the start, its rows where they stood before it', () => {
		const played = { change: false, elapsed: COUNT_MS + 40 };
		expect(rankedMotionOf(false, played, false)).toEqual({ moved: true, elapsed: COUNT_MS + 40 });
		expect(rankedMotionOf(true, played, false)).toEqual({ moved: false, elapsed: 0 });
		expect(rankedMotionOf(true, { change: true, elapsed: 120 }, false)).toEqual({
			moved: true,
			elapsed: 120,
		});
	});

	it('shows every change at once with less motion', () => {
		expect(rankedMotionOf(undefined, null, true)).toEqual({ moved: true, elapsed: COUNT_MS });
		expect(rankedMotionOf(true, { change: false, elapsed: 0 }, true)).toEqual({
			moved: true,
			elapsed: COUNT_MS,
		});
	});
});
