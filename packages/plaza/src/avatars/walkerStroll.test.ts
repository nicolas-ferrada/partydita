import { describe, expect, it } from 'vitest';
import type { Point } from '../nav/grid';
import { createPlazaGrid, SEAT_FOOTPRINTS } from '../nav/walkable';
import { distanceTo } from '../reach';
import { groundOf } from '../seasons/ground';
import { SEASONS } from '../seasons/seasons';
import { strollAt, STRETCH_MS } from '../stroll';
import { WALKER_GAIT } from './gait';
import { createWalkerStroll, SLOWER, walkerSeed } from './walkerStroll';

const NOW = Date.UTC(2026, 11, 14, 12);
const SEEDS = [0, 1, 2, 3, 4, 5].map(walkerSeed);
const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);
/** The plaza's ground as the holidays dress it, a tree and a pile of gifts on it. */
function holidayGrid() {
	const grid = createPlazaGrid();
	grid.setExtra(groundOf(SEASONS.find(({ id }) => id === 'holidays')?.pieces ?? []));
	return grid;
}

describe('walkerSeed', () => {
	it('is its own for each place in the cast, and never a member’s id', () => {
		expect(new Set(SEEDS).size).toBe(SEEDS.length);
		// A player's id is a UUID, and a bot's as `@bot:1`: neither holds a space.
		for (const seed of SEEDS) {
			expect(seed).toContain(' ');
			expect(seed).not.toBe('@bot:1');
		}
	});
});

describe('createWalkerStroll', () => {
	it('has each walker in the same place at the same time, however each screen came to ask', () => {
		const grid = createPlazaGrid().strolling;
		for (const seed of SEEDS) {
			// One screen asks from the start, every frame; another comes later, and one later still,
			// on a grid of its own.
			const early = createWalkerStroll(seed, grid);
			const late = createWalkerStroll(seed, grid);
			const later = createWalkerStroll(seed, createPlazaGrid().strolling);
			for (let time = NOW; time < NOW + 120_000; time += 1000 / 30) {
				const here = early.where(time);
				if (time >= NOW + 40_000) expect(late.where(time)).toEqual(here);
				if (time >= NOW + 90_000) expect(later.where(time)).toEqual(here);
			}
		}
	});

	it('places one that comes later mid-walk where the one there all along has it', () => {
		const grid = createPlazaGrid().strolling;
		const seed = walkerSeed(0);
		const early = createWalkerStroll(seed, grid);
		// Over the first minute on, find a moment where the walker is halfway through a walk.
		let middle: number | undefined;
		let walked = 0;
		for (let time = NOW; time < NOW + 60_000 && middle === undefined; time += 100) {
			walked = early.where(time).way ? walked + 1 : 0;
			if (walked === 30) middle = time;
		}
		if (middle === undefined) throw new Error('No walk under way');
		const late = createWalkerStroll(seed, grid);
		const there = late.where(middle);
		expect(there.way).not.toBeNull();
		expect(there).toEqual(early.where(middle));
		// And they go on alike.
		for (let time = middle; time < middle + 10_000; time += 1000 / 60) {
			expect(late.where(time)).toEqual(early.where(time));
		}
	});

	it.each(SEEDS)(
		'walks %s at the walkers’ pace, each walk over before the next, so it never jumps',
		(seed) => {
			const grid = holidayGrid().strolling;
			const stroll = createWalkerStroll(seed, grid);
			const STEP = 100;
			let last = stroll.where(NOW).at;
			let walks = 0;
			let wasWalking = false;
			for (let time = NOW + STEP; time < NOW + 30 * 60_000; time += STEP) {
				const { at, way } = stroll.where(time);
				// Never further than its pace takes it, round a corner a little less.
				expect(apart(last, at)).toBeLessThanOrEqual(WALKER_GAIT.speed * (STEP / 1000) + 1e-9);
				// Walking, it covers its pace's ground, but where a corner cuts the way short.
				if (way && wasWalking) expect(apart(last, at)).toBeGreaterThan(0);
				expect(grid.isFree(at.x, at.z)).toBe(true);
				if (way && !wasWalking) walks += 1;
				wasWalking = way !== null;
				last = at;
			}
			// A walk sets off about once a stretch of the walkers' slower clock.
			const stretches = (30 * 60_000) / (STRETCH_MS * SLOWER);
			expect(walks).toBeGreaterThan(stretches * 0.8);
			expect(walks).toBeLessThan(stretches * 1.2);
		},
	);

	it('ends each walk where the stroll’s walk goes, and rests there until the next sets off', () => {
		const grid = createPlazaGrid().strolling;
		const seed = walkerSeed(3);
		const stroll = createWalkerStroll(seed, grid);
		let time = NOW;
		for (let walk = 0; walk < 20; walk++) {
			const step = strollAt(seed, time / SLOWER);
			// Just before the next sets off, on the walkers' clock, it stands where the walk went.
			const end = stroll.where(step.next * SLOWER - 1);
			expect(end.way).toBeNull();
			expect(apart(end.at, step.walk.to)).toBeLessThan(1e-9);
			time = step.next * SLOWER + 1;
		}
	});

	it('keeps off the table’s seats, as every stroll does', () => {
		const grid = holidayGrid().strolling;
		const KEEPS = 0.38 - (grid.cell * Math.SQRT2) / 2;
		let closest = Infinity;
		for (let place = 0; place < 12; place++) {
			const stroll = createWalkerStroll(walkerSeed(place), grid);
			for (let time = NOW; time < NOW + 10 * 60_000; time += 100) {
				const { at } = stroll.where(time);
				for (const seat of SEAT_FOOTPRINTS)
					closest = Math.min(closest, distanceTo(seat, at.x, at.z));
			}
		}
		expect(closest).toBeGreaterThanOrEqual(KEEPS);
	});

	it('works out each walk’s path once, as it sets off, not on every frame', () => {
		const grid = createPlazaGrid().strolling;
		let searches = 0;
		const counted = {
			...grid,
			findPath: (from: Point, to: Point) => {
				searches += 1;
				return grid.findPath(from, to);
			},
		};
		const seed = walkerSeed(1);
		const stroll = createWalkerStroll(seed, counted);
		let steps = 0;
		let began: number | undefined;
		for (let time = NOW; time < NOW + 5 * 60_000; time += 1000 / 60) {
			stroll.where(time);
			const step = strollAt(seed, time / SLOWER);
			if (step.began !== began) {
				began = step.began;
				steps += 1;
			}
		}
		expect(searches).toBe(steps);
	});
});
