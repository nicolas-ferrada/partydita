import { describe, expect, it, vi } from 'vitest';
import { PLAYER_GAIT } from './avatars/gait';
import { createPlazaGrid, SEAT_FOOTPRINTS } from './nav/walkable';
import { distanceTo } from './reach';
import { OFF_TABLES, STRETCH_MS, strollAt, WAIT_MS, walkedTo, walkTime } from './stroll';
import { TABLES } from './tables';
import type { Place } from './walk';

// The client's entry loads this module without the plaza, so Three.js must never be among what it
// brings: here, importing Three.js throws, and this file can't load if it is.
vi.mock('three', () => {
	throw new Error('Three.js was imported');
});

const grid = createPlazaGrid();
const NOW = Date.UTC(2026, 10, 8, 12);
const SEEDS = ['@bot:1', '@bot:2', '@bot:3'];
const apart = (a: Place, b: Place): number => Math.hypot(a.x - b.x, a.z - b.z);
/** How near `at` comes to any seat's footprint: 0 on one. */
const toSeats = (at: Place): number =>
	Math.min(...SEAT_FOOTPRINTS.map((seat) => distanceTo(seat, at.x, at.z)));
/** The least a stroll keeps from a seat's footprint: the clearance, but for half a cell's diagonal. */
const KEEPS = 0.38 - (grid.cell * Math.SQRT2) / 2;

describe('strollAt', () => {
	it('gives the same walk for the same seed and time, and another seed another', () => {
		expect(strollAt('@bot:1', NOW)).toEqual(strollAt('@bot:1', NOW));
		expect(strollAt('@bot:2', NOW).walk).not.toEqual(strollAt('@bot:1', NOW).walk);
	});

	it.each(SEEDS)(
		'walks %s from where each walk ended to free ground off the tables and their seats',
		(seed) => {
			let time = NOW;
			for (let walk = 0; walk < 200; walk++) {
				const step = strollAt(seed, time);
				expect(step.began).toBeLessThanOrEqual(time);
				expect(step.next).toBeGreaterThan(time);
				const { at, to } = step.walk;
				expect(grid.strolling.isFree(to.x, to.z)).toBe(true);
				for (const table of TABLES) {
					expect(distanceTo(table.footprint, to.x, to.z)).toBeGreaterThanOrEqual(OFF_TABLES);
				}
				// The same walk all along until the next one, which sets off from where it ends.
				expect(strollAt(seed, step.next - 1)).toEqual(step);
				const next = strollAt(seed, step.next);
				expect(next.began).toBe(step.next);
				expect(next.walk.at).toEqual(to);
				// It ends before the next sets off, a wait between the two at the least.
				expect(next.began - step.began).toBeGreaterThanOrEqual(STRETCH_MS - WAIT_MS);
				expect(walkTime(at, to)).toBeLessThan(STRETCH_MS - WAIT_MS);
				time = step.next + 1;
			}
		},
	);

	it('never walks a stroller over a seat: each walk of a dozen strolls keeps off every seat', () => {
		let closest = Infinity;
		for (let bot = 1; bot <= 12; bot++) {
			let time = NOW;
			for (let walk = 0; walk < 60; walk++) {
				const step = strollAt(`@bot:${bot}`, time);
				const { at, to } = step.walk;
				const seconds = walkTime(at, to) / 1000;
				for (let t = 0; t <= seconds + 0.1; t += 0.1)
					closest = Math.min(closest, toSeats(walkedTo(at, to, t)));
				time = step.next;
			}
		}
		expect(closest).toBeGreaterThanOrEqual(KEEPS);
	});

	it('sets strollers off at times of their own', () => {
		const began = SEEDS.map((seed) => strollAt(seed, NOW).began);
		expect(new Set(began).size).toBe(SEEDS.length);
	});

	it('loads without Three.js', async () => {
		await expect(import('./stroll')).resolves.toHaveProperty('strollAt');
		await expect(import('three')).rejects.toThrow();
	});
});

describe('walkedTo', () => {
	// Before the table's left end and behind its seats there, the way going round its end.
	const WEST: Place = { x: -7.5, z: 2.5 };
	const EAST: Place = { x: -4.5, z: -2.6 };

	it('is where the walk set off at first, and where it goes once there', () => {
		expect(walkedTo(WEST, EAST, 0)).toEqual(WEST);
		expect(walkedTo(WEST, EAST, 60)).toEqual(EAST);
	});

	it('goes along the plaza’s paths at the members’ pace, around what stands in the way', () => {
		let last = WEST;
		for (let tenth = 1; tenth <= 50; tenth++) {
			const here = walkedTo(WEST, EAST, tenth / 10);
			expect(grid.isFree(here.x, here.z)).toBe(true);
			expect(apart(last, here)).toBeLessThanOrEqual((PLAYER_GAIT.speed / 10) * 1.0001);
			last = here;
		}
		expect(last).toEqual(EAST);
	});

	it('goes round the seats on a stroll, and into one on the way to sit there', () => {
		const seat = TABLES[0]?.seats[0];
		if (!seat) throw new Error('no seat');
		// From before the table to behind its middle seats.
		const from: Place = { x: seat.x, z: 2.6 };
		const behind: Place = { x: seat.x, z: -3.6 };
		const strolled: Place[] = [];
		const walked: Place[] = [];
		for (let tenth = 0; tenth <= 150; tenth++) {
			strolled.push(walkedTo(from, behind, tenth / 10));
			walked.push(walkedTo(from, seat, tenth / 10, false));
		}
		expect(strolled.at(-1)).toEqual(behind);
		expect(Math.min(...strolled.map(toSeats))).toBeGreaterThanOrEqual(KEEPS);
		expect(apart(walked.at(-1) ?? from, seat)).toBeLessThan(1e-9);
	});

	it('takes as long as walkTime says to get there', () => {
		const time = walkTime(WEST, EAST);
		expect(apart(walkedTo(WEST, EAST, time / 1000), EAST)).toBeLessThan(1e-9);
		expect(apart(walkedTo(WEST, EAST, (time - 200) / 1000), EAST)).toBeGreaterThan(0.5);
		expect(walkTime(EAST, EAST)).toBe(0);
	});
});
