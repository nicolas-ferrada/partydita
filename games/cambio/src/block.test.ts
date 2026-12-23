import { describe, expect, it } from 'vitest';
import { endsAt, momentAt, playEndOf, playStartOf, seedAt, slotsOf, tickAt } from './block';
import { msOf, schedule, seedOf } from './sim';

const STARTS = 1_765_300_012_345;
const VIEW = { list: ['infla', 'carril', 'cuerda', 'infla'], level: 1, speed: 10 } as const;

describe('slotsOf', () => {
	it('schedules the block as the shared simulation does', () => {
		expect(slotsOf(VIEW)).toEqual(schedule(['infla', 'carril', 'cuerda', 'infla'], 1, 10));
	});

	it('can’t schedule a block that names a microgame this app doesn’t have', () => {
		expect(slotsOf({ ...VIEW, list: ['infla', 'a_newer_one', 'cuerda', 'infla'] })).toBeNull();
		expect(slotsOf({ ...VIEW, list: ['constructor'] })).toBeNull();
	});
});

describe('momentAt', () => {
	const slots = slotsOf(VIEW) ?? [];
	const [first, second] = slots;

	it('counts down before the block’s first order', () => {
		expect(momentAt(slots, STARTS, STARTS - 1)).toEqual({ kind: 'before' });
	});

	it('shows each microgame’s order, its play by step on the server’s clock, and its payoff', () => {
		if (!first || !second) throw new Error('A block of four.');
		expect(momentAt(slots, STARTS, STARTS)).toEqual({ kind: 'order', i: 0 });
		const play = playStartOf(first, STARTS);
		expect(play).toBe(STARTS + 1000);
		expect(momentAt(slots, STARTS, play - 1)).toEqual({ kind: 'order', i: 0 });
		expect(momentAt(slots, STARTS, play)).toEqual({ kind: 'play', i: 0, tick: 0 });
		expect(momentAt(slots, STARTS, play + 1000)).toEqual({ kind: 'play', i: 0, tick: 60 });
		expect(momentAt(slots, STARTS, playEndOf(first, STARTS) - 1)).toEqual({
			kind: 'play',
			i: 0,
			tick: 359,
		});
		expect(momentAt(slots, STARTS, playEndOf(first, STARTS))).toEqual({ kind: 'payoff', i: 0 });
		expect(momentAt(slots, STARTS, STARTS + msOf(first.end))).toEqual({ kind: 'order', i: 1 });
	});

	it('waits for the room past the last payoff', () => {
		const last = slots[slots.length - 1];
		expect(momentAt(slots, STARTS, STARTS + msOf(last?.end ?? 0))).toEqual({ kind: 'after' });
	});
});

describe('tickAt', () => {
	it('counts steps from the play’s start as the simulation rounds them, down', () => {
		const slot = (slotsOf({ ...VIEW, speed: 11 }) ?? [])[1];
		if (!slot) throw new Error('A second microgame.');
		const start = playStartOf(slot, STARTS);
		expect(start).toBe(STARTS + msOf(slot.play));
		expect(tickAt(slot, STARTS, start)).toBe(0);
		expect(tickAt(slot, STARTS, start + 16.6)).toBe(0);
		expect(tickAt(slot, STARTS, start + 16.7)).toBe(1);
		expect(tickAt(slot, STARTS, start - 1)).toBe(-1);
	});
});

describe('endsAt', () => {
	const slots = slotsOf(VIEW) ?? [];
	const [first] = slots;
	if (!first) throw new Error('A block of four.');
	const end = STARTS + msOf(first.end);

	it('keeps the microgame on screen as the next block comes until its payoff ends', () => {
		expect(endsAt(slots, STARTS, end + 1500, playEndOf(first, STARTS) + 10)).toBe(end);
		expect(endsAt(slots, STARTS, end + 1500, playStartOf(first, STARTS) + 10)).toBe(end);
	});

	it('never keeps it past the next block’s start', () => {
		expect(endsAt(slots, STARTS, end - 100, playEndOf(first, STARTS))).toBe(end - 100);
		expect(endsAt(slots, STARTS, end - 100, end - 100)).toBeNull();
	});

	it('keeps none where the block showed no microgame, or only its order', () => {
		expect(endsAt(slots, STARTS, end + 1500, STARTS - 10)).toBeNull();
		expect(endsAt(slots, STARTS, end + 1500, STARTS + 10)).toBeNull();
		const last = slots[slots.length - 1];
		expect(endsAt(slots, STARTS, end + 60_000, STARTS + msOf(last?.end ?? 0))).toBeNull();
	});
});

describe('seedAt', () => {
	it('gives each microgame its own seed, as the simulation makes it', () => {
		expect(seedAt({ seed: 2860486313, block: 2 }, 3)).toBe(seedOf(2860486313, 2, 3));
	});
});
