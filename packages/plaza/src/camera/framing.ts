// Which of a table's seats its views frame: those taken and the two in its middle, with every seat
// between them, as a run of its seats from the strip's left; and that run eased as people sit down
// and get up, over the views' move, the view blended between the runs it passes.
import type { Seat } from '../avatars/crowd';
import { blendAt, stepBlend, type Blend } from '../blend';
import { mixShots, type Shot } from '../shot';
import type { Table } from '../tables';
import { MOVE_RATE, type View } from './director';
import { seatsFromLeft } from './strip';

/**
 * A run of a table's seats, from `lo` to `hi` by their place from its strip's left (seatsFromLeft):
 * whole numbers, or between them on its way from one run to another.
 */
export interface SeatRun {
	readonly lo: number;
	readonly hi: number;
}

/**
 * How many of a table's seats its views frame with nobody seated: the first it lists, its middle
 * ones. Whoever sits off to one side is framed with them, so that the camera stays on the table.
 */
const MIDDLE = 2;

/**
 * This close to the run it eases to, in seats, it's there: well under a millimetre at the
 * table, as the director's moves end.
 */
const ARRIVED = 1e-3;

// Each table's seats from its strip's left, worked out once: the run is asked for on every frame.
const orders = new WeakMap<Table, readonly number[]>();
const fromLeft = (table: Table): readonly number[] => {
	let order = orders.get(table);
	if (!order) {
		order = seatsFromLeft(table);
		orders.set(table, order);
	}
	return order;
};

/** The run of `table`'s seats that frames those `held` says someone holds, and its middle ones. */
export function framedRun(table: Table, held: (seat: Seat) => boolean): SeatRun {
	let lo = Infinity;
	let hi = -Infinity;
	for (const [i, place] of fromLeft(table).entries()) {
		const seat = table.seats[place];
		if (place >= MIDDLE && !(seat && held(seat))) continue;
		lo = Math.min(lo, i);
		hi = Math.max(hi, i);
	}
	return { lo, hi };
}

/** The seats of `table` in the whole run `run`, from the left. */
export function framedSeats(table: Table, { lo, hi }: SeatRun): Seat[] {
	return fromLeft(table)
		.slice(lo, hi + 1)
		.flatMap((place) => table.seats[place] ?? []);
}

export interface Framing {
	/** The run its views frame now: the one it was last told, or on its way there. */
	readonly run: SeatRun;
	/** Whether it has eased all the way to the run it was last told. */
	readonly settled: boolean;
	/**
	 * Frames `run` from now on, easing there over the views' move from where it is, at the pace it
	 * has, or with `now`, at once.
	 */
	frame(run: SeatRun, now?: boolean): void;
	/** Eases on by `dt` seconds. */
	step(dt: number): void;
}

/** A framing of `run`. */
export function createFraming(run: SeatRun): Framing {
	let lo: Blend = blendAt(run.lo);
	let hi: Blend = blendAt(run.hi);
	const settled = (): boolean => lo.value === lo.goal && hi.value === hi.goal;
	return {
		get run() {
			return { lo: lo.value, hi: hi.value };
		},
		get settled() {
			return settled();
		},
		frame(next, now = false) {
			if (now) {
				lo = blendAt(next.lo);
				hi = blendAt(next.hi);
			} else {
				lo.goal = next.lo;
				hi.goal = next.hi;
			}
		},
		step(dt) {
			if (settled()) return;
			for (const end of [lo, hi]) {
				stepBlend(end, MOVE_RATE, dt);
				if (Math.abs(end.value - end.goal) < ARRIVED) {
					end.value = end.goal;
					end.velocity = 0;
				}
			}
		},
	};
}

/**
 * The view that frames the run of seats `run()` gives on every frame, as `viewOf` frames each
 * whole run, which it asks once per run: on a run on its way, its view is blended between the views
 * of the whole runs either side of it, so that passing one never jumps.
 */
export function framedView(run: () => SeatRun, viewOf: (run: SeatRun) => View): View {
	const views = new Map<string, View>();
	const of = (lo: number, hi: number): View => {
		const key = `${lo} ${hi}`;
		let view = views.get(key);
		if (!view) {
			view = viewOf({ lo, hi });
			views.set(key, view);
		}
		return view;
	};
	return (aspect) => {
		const { lo, hi } = run();
		const i = Math.floor(lo);
		const j = Math.floor(hi);
		const across = (to: number): Shot =>
			lo > i ? mixShots(of(i, to)(aspect), of(i + 1, to)(aspect), lo - i) : of(i, to)(aspect);
		return hi > j ? mixShots(across(j), across(j + 1), hi - j) : across(j);
	};
}
