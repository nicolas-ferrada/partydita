import { describe, expect, it } from 'vitest';
import { BEAT_LATE_MS, jingleRateOf } from './beat';
import { momentAt, playStartOf } from './block';
import {
	AGAIN_AT,
	followOrder,
	FULL_AT,
	orderLook,
	PRESS_AT,
	pressesOf,
	TAP_DOWN,
	type OrderLook,
} from './order';
import { MICROGAME, MICROGAMES, msOf, schedule, type MicrogameId } from './sim';

const START = 50_000;

/** The order's look at each hundredth of the way through it. */
const through = (look: (at: number) => OrderLook): OrderLook[] =>
	Array.from({ length: 101 }, (_, k) => look(k / 100));

/** How many times the finger goes down through the order. */
const pressesIn = (looks: readonly OrderLook[]): number =>
	looks.filter(({ pressed }, k) => pressed && !(looks[k - 1]?.pressed ?? false)).length;

/** Everything a follower played through a block of `list` at `speed`, each with when, a millisecond at a time. */
function heardThrough(list: readonly MicrogameId[], speed: number, block = 1) {
	const slots = schedule(list, 1, speed);
	const view = { block, startsAt: START, speed };
	const heard: { at: number; what: string }[] = [];
	let now = START - 100;
	const at = followOrder({
		hold: (rate) => heard.push({ at: now, what: `hold ×${rate}` }),
		tap: () => heard.push({ at: now, what: 'tap' }),
	});
	const end = START + msOf(slots[slots.length - 1]?.end ?? 0);
	for (; now < end; now += 1) {
		const moment = momentAt(slots, START, now);
		at({ view, moment, slot: 'i' in moment ? (slots[moment.i] ?? null) : null }, now);
	}
	return { slots, heard };
}

describe('the order’s look', () => {
	it('presses the finger at the same moment for a hold and a tap, in the same place', () => {
		for (const control of ['hold', 'tap'] as const) {
			expect(orderLook(control, PRESS_AT - 0.01, false).pressed, control).toBe(false);
			expect(orderLook(control, PRESS_AT, false).pressed, control).toBe(true);
		}
	});

	it('keeps a hold’s finger down as its ring fills, evenly, full before the play', () => {
		const looks = through((at) => orderLook('hold', at, false));
		expect(pressesIn(looks)).toBe(1);
		expect(looks.slice(Math.round(PRESS_AT * 100)).every(({ pressed }) => pressed)).toBe(true);
		expect(orderLook('hold', 0, false).ring).toBe(0);
		expect(orderLook('hold', PRESS_AT, false).ring).toBe(0);
		expect(orderLook('hold', (PRESS_AT + FULL_AT) / 2, false).ring).toBeCloseTo(0.5);
		expect(orderLook('hold', FULL_AT, false).ring).toBe(1);
		expect(orderLook('hold', 1, false).ring).toBe(1);
		const rings = looks.map(({ ring }) => ring ?? -1);
		expect(rings.every((ring, k) => ring >= (rings[k - 1] ?? 0))).toBe(true);
	});

	it('taps a tap’s finger twice, with no ring', () => {
		const looks = through((at) => orderLook('tap', at, false));
		expect(pressesIn(looks)).toBe(2);
		expect(looks.every(({ ring }) => ring === null)).toBe(true);
		expect(orderLook('tap', PRESS_AT + TAP_DOWN, false).pressed).toBe(false);
		expect(orderLook('tap', AGAIN_AT, false).pressed).toBe(true);
		expect(orderLook('tap', AGAIN_AT + TAP_DOWN, false).pressed).toBe(false);
		expect(orderLook('tap', 1, false).pressed).toBe(false);
	});

	it('moves nothing with less motion asked for: a hold’s finger down in its full ring, a tap’s up with none', () => {
		for (const look of through((at) => orderLook('hold', at, true))) {
			expect(look).toEqual({ pressed: true, ring: 1 });
		}
		for (const look of through((at) => orderLook('tap', at, true))) {
			expect(look).toEqual({ pressed: false, ring: null });
		}
	});

	it('presses as often as it’s heard: once for a hold, twice for a tap', () => {
		expect(pressesOf('hold')).toEqual([PRESS_AT]);
		expect(pressesOf('tap')).toEqual([PRESS_AT, AGAIN_AT]);
		// Each press heard lands while the finger is down, a hold's ring still empty.
		for (const control of ['hold', 'tap'] as const) {
			for (const share of pressesOf(control)) {
				expect(orderLook(control, share, false).pressed).toBe(true);
			}
		}
	});
});

describe('followOrder', () => {
	it('plays each order’s control as its finger presses: a hold’s sweep once, a tap’s tap twice', () => {
		// Every microgame, at ×1.0, ×1.1 and ×2.0: the shortest order a quarter of a second.
		for (const speed of [10, 11, 20]) {
			const { slots, heard } = heardThrough(MICROGAMES, speed);
			const expected = slots.flatMap((slot) => {
				const start = START + msOf(slot.at);
				const length = playStartOf(slot, START) - start;
				const { control } = MICROGAME[slot.id];
				return pressesOf(control).map((share) => ({
					at: Math.ceil(start + share * length),
					what: control === 'hold' ? `hold ×${jingleRateOf(speed)}` : 'tap',
				}));
			});
			expect(heard, String(speed)).toEqual(expected);
		}
	});

	it('tells a hold from a tap by ear: one sweep against two taps', () => {
		const hold = heardThrough(['infla'], 10).heard.map(({ what }) => what);
		const tap = heardThrough(['carril'], 10).heard.map(({ what }) => what);
		expect(MICROGAME.infla.control).toBe('hold');
		expect(MICROGAME.carril.control).toBe('tap');
		expect(hold).toEqual(['hold ×1']);
		expect(tap).toEqual(['tap', 'tap']);
	});

	it('plays the sweep faster, so higher, as the order is shorter: an octave up at ×2.0', () => {
		expect(heardThrough(['puente'], 20).heard.map(({ what }) => what)).toEqual(['hold ×2']);
	});

	it('lets a press a frame finds too late go, and plays each one once', () => {
		const [slot] = schedule(['carril'], 1, 10);
		if (slot === undefined) throw new Error('A block of one.');
		const view = { block: 1, startsAt: START, speed: 10 };
		const length = playStartOf(slot, START) - START;
		const played: string[] = [];
		const at = followOrder({ hold: () => played.push('hold'), tap: () => played.push('tap') });
		const frame = (now: number): void =>
			at({ view, moment: momentAt([slot], START, now), slot }, now);
		// The page comes back past the first press, in time for the second.
		frame(START + PRESS_AT * length + BEAT_LATE_MS + 1);
		expect(played).toEqual([]);
		frame(START + AGAIN_AT * length);
		frame(START + AGAIN_AT * length + 5);
		expect(played).toEqual(['tap']);
		// Nothing once the play starts.
		frame(playStartOf(slot, START) + 10);
		expect(played).toEqual(['tap']);
	});
});
