import { describe, expect, it } from 'vitest';
import {
	CLIMB_MS,
	createGovernor,
	SETTLE_MS,
	WINDOW_MS,
	type Governor,
	type GovernorOptions,
	type Verdict,
} from './governor';
import { createRandom } from '../random';
import { buildLadder } from './ladder';

const MINUTE = 60_000;

/** The ladder of a dense phone: high at 2, 1.75 and 1.5, medium at 1.5 and 1.25, low at 1.25 and 1. */
const LADDER = buildLadder(3);
const LAST = LADDER.length - 1;

const governor = (options: Partial<GovernorOptions> = {}): Governor =>
	createGovernor({
		rungs: LADDER.length,
		start: 0,
		range: { top: 0, bottom: LAST },
		mayGiveUp: true,
		...options,
	});

interface Event {
	readonly at: number;
	readonly verdict: Verdict;
	readonly rung: number;
}

/**
 * Feeds `g` the frames of a plaza that draws at `fpsAt` its rung and the time, for `ms`
 * milliseconds from `from`: every verdict other than hold, with the rung after it.
 */
function drive(
	g: Governor,
	fpsAt: (rung: number, now: number) => number,
	ms: number,
	from = 0,
): { events: Event[]; now: number } {
	const events: Event[] = [];
	let now = from;
	while (now < from + ms) {
		now += 1000 / fpsAt(g.rung, now);
		const verdict = g.frame(now);
		if (verdict !== 'hold') events.push({ at: now, verdict, rung: g.rung });
	}
	return { events, now };
}

const steps = (events: readonly Event[]): number[] =>
	events.filter((e) => e.verdict === 'step').map((e) => e.rung);

describe('the governor', () => {
	it('steps down in order, the resolution then the tier, with 1× last, and then gives up', () => {
		const g = governor();
		const { events } = drive(g, () => 20, 5 * MINUTE);
		expect(steps(events)).toEqual([1, 2, 3, 4, 5, 6]);
		expect(steps(events).map((rung) => LADDER[rung])).toEqual(LADDER.slice(1));
		expect(LADDER[LAST]).toEqual({ tier: 'low', pixelRatio: 1 });
		// Once at the last rung, and once only.
		expect(events.filter((e) => e.verdict === 'tooSlow')).toEqual([
			expect.objectContaining({ rung: LAST }),
		]);
		expect(events[events.length - 1]?.verdict).toBe('tooSlow');
	});

	it('watches a whole window after settling before each step', () => {
		const { events } = drive(governor(), () => 20, MINUTE);
		let since = 0;
		for (const event of events) {
			expect(event.at - since).toBeGreaterThanOrEqual(SETTLE_MS + WINDOW_MS);
			since = event.at;
		}
	});

	it('holds at 30 fps with a dropped frame now and then, as on a screen running at 30 Hz', () => {
		// 29 frames a second, as one in thirty dropped.
		const { events } = drive(governor(), () => 29, 10 * MINUTE);
		expect(events).toEqual([]);
	});

	it('never moves between the floor and the headroom', () => {
		for (const fps of [28, 35, 44]) {
			expect(drive(governor({ start: 3 }), () => fps, 10 * MINUTE).events).toEqual([]);
		}
	});

	it('steps up one rung at a time, each only after sustained headroom', () => {
		const g = governor({ start: 5 });
		const { events } = drive(g, () => 60, 5 * MINUTE);
		expect(steps(events)).toEqual([4, 3, 2, 1, 0]);
		let since = 0;
		for (const event of events) {
			expect(event.at - since).toBeGreaterThanOrEqual(SETTLE_MS + CLIMB_MS);
			since = event.at;
		}
	});

	it('starts the headroom over after a window without it', () => {
		const g = governor({ start: 3 });
		const fast = drive(g, () => 60, SETTLE_MS + CLIMB_MS - 2 * WINDOW_MS);
		expect(fast.events).toEqual([]);
		const ordinary = drive(g, () => 35, 2 * WINDOW_MS, fast.now);
		const again = drive(g, () => 60, CLIMB_MS + WINDOW_MS, ordinary.now);
		expect(steps(again.events)).toEqual([2]);
		expect(again.events[0]?.at).toBeGreaterThanOrEqual(ordinary.now + CLIMB_MS);
	});

	it("never climbs again to a rung it had to leave after climbing to it, so it can't flip", () => {
		// The best rung is too slow on this device; the next one has headroom.
		const g = governor();
		const { events } = drive(g, (rung) => (rung === 0 ? 20 : 60), 60 * MINUTE);
		expect(steps(events)).toEqual([1, 0, 1]);
		expect(g.rung).toBe(1);
	});

	it.each([
		[20, 15, 30],
		[15, 8, 40],
		[12, 5, 50],
	])(
		'settles for good where each rung draws %i fps, %i more per rung down, and wobbles up to %i more',
		(base, perRung, wobble) => {
			// The wobble changes every three seconds, so that some windows are too slow and some have
			// headroom on the same rung.
			const random = createRandom(7);
			const blocks: number[] = [];
			const noise = (now: number): number => {
				const block = Math.floor(now / 3000);
				while (blocks.length <= block) blocks.push(random());
				return blocks[block] ?? 0;
			};
			const g = governor();
			const fps = (rung: number, now: number): number =>
				base + rung * perRung + noise(now) * wobble;
			const { events } = drive(g, fps, 120 * MINUTE);
			const rungs = steps(events);
			// It did climb back, and it was too slow there again.
			expect(rungs.some((rung, i) => rung < (rungs[i - 1] ?? 0))).toBe(true);
			// Down through the ladder, and back up to each rung once at most.
			expect(rungs.length).toBeLessThanOrEqual(2 * LADDER.length);
			expect(events.filter((e) => e.at > 10 * MINUTE)).toEqual([]);
		},
	);

	it('gives up only on the last rung of the whole ladder, never on a fixed tier above it', () => {
		const high = governor({ range: { top: 0, bottom: 2 } });
		const { events } = drive(high, () => 10, 10 * MINUTE);
		expect(steps(events)).toEqual([1, 2]);
		expect(events.some((e) => e.verdict === 'tooSlow')).toBe(false);
	});

	it("doesn't give up when told it may not, as on a plaza shown again after it hid itself", () => {
		const g = governor({ start: LAST, mayGiveUp: false });
		expect(drive(g, () => 10, 10 * MINUTE).events).toEqual([]);
	});

	it('ignores the frames for a while after it settles, as after a pause', () => {
		const g = governor();
		const before = drive(g, () => 60, 10_000);
		g.settle();
		// The first frame after a pause comes late, and a few after it are slow: none of it counts.
		const slow = drive(g, () => 10, SETTLE_MS - 200, before.now + 30_000);
		expect(slow.events).toEqual([]);
		expect(drive(g, () => 60, MINUTE, slow.now).events).toEqual([]);
	});

	it('counts a stall as one slow frame, not as seconds of them', () => {
		const g = governor();
		const before = drive(g, () => 60, 10_000);
		expect(g.frame(before.now + 3000)).toBe('hold');
		expect(drive(g, () => 60, MINUTE, before.now + 3000).events).toEqual([]);
		expect(g.rung).toBe(0);
	});

	it('moves into a new range at once, and leaves no lock behind', () => {
		const g = governor();
		g.limit({ top: 5, bottom: LAST });
		expect(g.rung).toBe(5);
		g.limit({ top: 0, bottom: LAST });
		expect(g.rung).toBe(5);
		const { events } = drive(g, () => 60, 5 * MINUTE);
		expect(steps(events)).toEqual([4, 3, 2, 1, 0]);
	});

	it('jumps where it is told, within its range', () => {
		const g = governor({ start: 4, range: { top: 3, bottom: 4 } });
		g.jump(0);
		expect(g.rung).toBe(3);
		g.jump(LAST);
		expect(g.rung).toBe(4);
	});
});
