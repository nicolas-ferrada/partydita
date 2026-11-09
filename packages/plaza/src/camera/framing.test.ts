import { describe, expect, it } from 'vitest';
import type { Seat } from '../avatars/crowd';
import type { Shot } from '../shot';
import { TABLES } from '../tables';
import { MOVE_RATE, type View } from './director';
import { createFraming, framedRun, framedSeats, framedView, type SeatRun } from './framing';
import { seatsFromLeft } from './strip';

const DT = 1 / 60;
const table = TABLES[0];
if (!table) throw new Error('no table');

/** Whether one of `places` of the table's seats, by their place among its seats, is held. */
const holding =
	(places: readonly number[]) =>
	(seat: Seat): boolean =>
		places.some((place) => table.seats[place] === seat);

/** Where the seat of `place` among the table's seats shows from its strip's left. */
const fromLeft = (place: number): number => seatsFromLeft(table).indexOf(place);

describe('framedRun', () => {
	it('frames the two middle seats with nobody seated', () => {
		const run = framedRun(table, () => false);
		expect(run).toEqual({ lo: fromLeft(0), hi: fromLeft(1) });
		expect(run.hi - run.lo).toBe(1);
	});

	it('frames a party seated from the middle out, and nothing past it', () => {
		for (const party of [1, 2, 4, 6, 9, 12]) {
			const places = Array.from({ length: party }, (_, place) => place);
			const run = framedRun(table, holding(places));
			const shown = places.map(fromLeft);
			expect(run.lo, `${party}`).toBe(Math.min(fromLeft(0), fromLeft(1), ...shown));
			expect(run.hi, `${party}`).toBe(Math.max(fromLeft(0), fromLeft(1), ...shown));
			expect(run.hi - run.lo + 1, `${party}`).toBe(Math.max(2, party));
		}
	});

	it('takes in the table’s middle with whoever sits off to one side', () => {
		const end = table.seats.length - 1;
		const run = framedRun(table, holding([end]));
		const sides = [fromLeft(end), fromLeft(0), fromLeft(1)];
		expect(run).toEqual({ lo: Math.min(...sides), hi: Math.max(...sides) });
	});
});

describe('framedSeats', () => {
	it('gives the seats of a run, from the left, every one between its ends included', () => {
		const order = seatsFromLeft(table);
		expect(framedSeats(table, { lo: 3, hi: 8 })).toEqual(
			order.slice(3, 9).map((place) => table.seats[place]),
		);
		expect(framedSeats(table, { lo: 0, hi: table.seats.length - 1 })).toHaveLength(
			table.seats.length,
		);
	});
});

describe('createFraming', () => {
	it('frames a run at once, settled there', () => {
		const framing = createFraming({ lo: 5, hi: 6 });
		expect(framing.run).toEqual({ lo: 5, hi: 6 });
		expect(framing.settled).toBe(true);
		framing.frame({ lo: 2, hi: 9 }, true);
		expect(framing.run).toEqual({ lo: 2, hi: 9 });
		expect(framing.settled).toBe(true);
	});

	it('eases to a new run over the views’ move, never past it, and settles on it exactly', () => {
		const framing = createFraming({ lo: 5, hi: 6 });
		framing.frame({ lo: 3, hi: 8 });
		expect(framing.settled).toBe(false);
		expect(framing.run).toEqual({ lo: 5, hi: 6 });
		let last = framing.run;
		let t = 0;
		// About as far along as a move of the camera's at the same time: 90% in about 3.9 / rate.
		for (; t < 3.9 / MOVE_RATE; t += DT) framing.step(DT);
		expect(framing.run.lo).toBeCloseTo(3.2, 1);
		expect(framing.run.hi).toBeCloseTo(7.8, 1);
		for (; !framing.settled && t < 5; t += DT) {
			framing.step(DT);
			const { lo, hi } = framing.run;
			expect(lo).toBeLessThanOrEqual(last.lo);
			expect(lo).toBeGreaterThanOrEqual(3);
			expect(hi).toBeGreaterThanOrEqual(last.hi);
			expect(hi).toBeLessThanOrEqual(8);
			last = framing.run;
		}
		expect(t).toBeLessThan(2.5);
		expect(framing.run).toEqual({ lo: 3, hi: 8 });
	});

	it('bends to a run changed on the way from where it is, at the pace it has', () => {
		const framing = createFraming({ lo: 5, hi: 6 });
		framing.frame({ lo: 5, hi: 8 });
		const his: number[] = [];
		for (let t = 0; t < 3; t += DT) {
			// Someone else sits further out a quarter of a second in, and someone gets up later.
			if (Math.abs(t - 0.25) < DT / 2) framing.frame({ lo: 5, hi: 10 });
			if (Math.abs(t - 0.6) < DT / 2) framing.frame({ lo: 5, hi: 9 });
			framing.step(DT);
			his.push(framing.run.hi);
		}
		expect(framing.run.hi).toBe(9);
		// Each step goes on about as far as the one before it: its pace never jumps. Set off again
		// from rest at a quarter of a second, it would go from about 0.06 of a seat a step to none.
		for (let i = 2; i < his.length; i++) {
			const now = (his[i] ?? 0) - (his[i - 1] ?? 0);
			const before = (his[i - 1] ?? 0) - (his[i - 2] ?? 0);
			expect(Math.abs(now - before), `step ${i}`).toBeLessThan(0.02);
		}
	});

	it('stays put for the run it frames already', () => {
		const framing = createFraming({ lo: 4, hi: 7 });
		framing.frame({ lo: 4, hi: 7 });
		expect(framing.settled).toBe(true);
	});
});

describe('framedView', () => {
	/** A view whose shot says which run it frames, at any shape. */
	const views: SeatRun[] = [];
	const viewOf = (run: SeatRun): View => {
		views.push(run);
		return (aspect) => ({
			az: 90,
			el: 16,
			dist: 10 * (run.hi - run.lo) + aspect,
			fov: 20,
			target: { x: run.lo, y: 0, z: run.hi },
			shift: [0, 0],
		});
	};

	it('frames a whole run as its own view does, and makes each run’s view once', () => {
		views.length = 0;
		let run: SeatRun = { lo: 4, hi: 7 };
		const view = framedView(() => run, viewOf);
		expect(view(2)).toEqual(viewOf({ lo: 4, hi: 7 })(2));
		views.length = 0;
		view(3);
		run = { lo: 3, hi: 7 };
		view(3);
		run = { lo: 4, hi: 7 };
		view(3);
		expect(views).toEqual([{ lo: 3, hi: 7 }]);
	});

	it('blends the views of the whole runs either side of a run on its way', () => {
		let run: SeatRun = { lo: 3.25, hi: 7 };
		const view = framedView(() => run, viewOf);
		const shot = view(2);
		expect(shot.target.x).toBeCloseTo(3.25, 9);
		expect(shot.dist).toBeCloseTo(10 * 3.75 + 2, 9);
		run = { lo: 3.25, hi: 7.5 };
		expect(view(2).target.z).toBeCloseTo(7.5, 9);
		expect(view(2).dist).toBeCloseTo(10 * 4.25 + 2, 9);
	});

	it('never jumps as a run on its way passes a whole one', () => {
		let run: SeatRun = { lo: 4, hi: 7 };
		const view = framedView(() => run, viewOf);
		const at = (lo: number, hi: number): Shot => {
			run = { lo, hi };
			return view(2);
		};
		for (const [lo, hi] of [
			[4, 7],
			[3, 8],
			[4, 6],
		] as const) {
			const exact = at(lo, hi);
			for (const near of [at(lo - 1e-9, hi), at(lo, hi + 1e-9), at(lo - 1e-9, hi + 1e-9)])
				expect(near.dist).toBeCloseTo(exact.dist, 6);
		}
	});
});
