import { describe, expect, it } from 'vitest';
import { createSlices, SLICE_MS } from './slices';

/** A clock the test moves, and the turns the page was given. */
function setup() {
	let now = 1000;
	let turns = 0;
	const slices = createSlices({
		now: () => now,
		nextTask: () => {
			turns++;
			return Promise.resolve();
		},
	});
	return {
		slices,
		advance: (ms: number) => {
			now += ms;
		},
		turns: () => turns,
	};
}

describe('createSlices', () => {
	it('goes on within the slice, giving the page no turn', async () => {
		const { slices, advance, turns } = setup();
		advance(SLICE_MS - 1);
		await slices.pause();
		expect(turns()).toBe(0);
	});

	it('gives the page a turn once the slice has run its time', async () => {
		const { slices, advance, turns } = setup();
		advance(SLICE_MS);
		await slices.pause();
		expect(turns()).toBe(1);
	});

	it('starts a new slice after the turn', async () => {
		const { slices, advance, turns } = setup();
		advance(SLICE_MS + 30);
		await slices.pause();
		advance(SLICE_MS - 1);
		await slices.pause();
		expect(turns()).toBe(1);
		advance(1);
		await slices.pause();
		expect(turns()).toBe(2);
	});
});
