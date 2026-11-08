import { HEARTBEAT_ANSWER_MS, HEARTBEAT_INTERVAL_MS } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import type { Timers } from '../timers';
import { createHeartbeat, LATE_TIMER_MS } from './heartbeat';

/** Timers that run only when the test moves the time on, each at the time it's due. */
function fakeClock() {
	let now = 0;
	let last = 0;
	const due = new Map<number, { readonly at: number; readonly run: () => void }>();
	const timers: Timers = {
		setTimeout(run, ms) {
			due.set(++last, { at: now + ms, run });
			return last;
		},
		clearTimeout(id) {
			due.delete(id);
		},
	};
	const next = (until: number) =>
		[...due].filter(([, timer]) => timer.at <= until).sort(([, a], [, b]) => a.at - b.at)[0];
	return {
		timers,
		now: () => now,
		/** Moves the time on, running each timer as its time comes, or at once if it's overdue. */
		advance(ms: number) {
			const until = now + ms;
			for (let found = next(until); found; found = next(until)) {
				const [id, timer] = found;
				due.delete(id);
				now = Math.max(now, timer.at);
				timer.run();
			}
			now = until;
		},
		/** The device sleeps: the time moves on, and the timers run late, on the next advance. */
		sleep(ms: number) {
			now += ms;
		},
	};
}

function setUp() {
	const clock = fakeClock();
	const beat = vi.fn();
	const dead = vi.fn();
	const heartbeat = createHeartbeat({ timers: clock.timers, now: clock.now, beat, dead });
	heartbeat.start();
	return { clock, beat, dead, heartbeat };
}

describe('createHeartbeat', () => {
	it('beats on the schedule while each beat is answered', () => {
		const { clock, beat, dead, heartbeat } = setUp();
		clock.advance(HEARTBEAT_INTERVAL_MS - 1);
		expect(beat).not.toHaveBeenCalled();
		for (let beats = 1; beats <= 3; beats += 1) {
			clock.advance(1);
			expect(beat).toHaveBeenCalledTimes(beats);
			heartbeat.heard(false);
			clock.advance(HEARTBEAT_INTERVAL_MS - 1);
		}
		expect(dead).not.toHaveBeenCalled();
	});

	it('takes any message after a beat as its answer', () => {
		const { clock, dead, heartbeat } = setUp();
		clock.advance(HEARTBEAT_INTERVAL_MS + HEARTBEAT_ANSWER_MS - 1);
		heartbeat.heard(false);
		clock.advance(1);
		expect(dead).not.toHaveBeenCalled();
	});

	it('says the socket is dead when nothing answers in time, and beats no more', () => {
		const { clock, beat, dead } = setUp();
		clock.advance(HEARTBEAT_INTERVAL_MS + HEARTBEAT_ANSWER_MS);
		expect(dead).toHaveBeenCalledOnce();
		clock.advance(HEARTBEAT_INTERVAL_MS * 4);
		expect(beat).toHaveBeenCalledOnce();
		expect(dead).toHaveBeenCalledOnce();
	});

	it('beats once more when the wait ran late, as after the device slept, before deciding', () => {
		const { clock, beat, dead, heartbeat } = setUp();
		clock.advance(HEARTBEAT_INTERVAL_MS);
		clock.sleep(60_000);
		clock.advance(0);
		expect(dead).not.toHaveBeenCalled();
		expect(beat).toHaveBeenCalledTimes(2);
		heartbeat.heard(true);
		clock.advance(HEARTBEAT_ANSWER_MS);
		expect(dead).not.toHaveBeenCalled();
	});

	it('decides once the beat after a late wait goes unanswered, late or not', () => {
		const onTime = setUp();
		onTime.clock.advance(HEARTBEAT_INTERVAL_MS);
		onTime.clock.sleep(60_000);
		onTime.clock.advance(HEARTBEAT_ANSWER_MS);
		expect(onTime.dead).toHaveBeenCalledOnce();

		const late = setUp();
		late.clock.advance(HEARTBEAT_INTERVAL_MS);
		late.clock.sleep(60_000);
		late.clock.advance(0);
		late.clock.sleep(60_000);
		late.clock.advance(0);
		expect(late.dead).toHaveBeenCalledOnce();
	});

	it('takes a timer a little late as on time', () => {
		const { clock, dead } = setUp();
		clock.advance(HEARTBEAT_INTERVAL_MS);
		clock.sleep(HEARTBEAT_ANSWER_MS + LATE_TIMER_MS - 1);
		clock.advance(0);
		expect(dead).toHaveBeenCalledOnce();
	});

	it('checks at once, waiting for one answer at a time, and the schedule starts from there', () => {
		const { clock, beat, dead, heartbeat } = setUp();
		clock.advance(HEARTBEAT_INTERVAL_MS - 1_000);
		heartbeat.check();
		heartbeat.check();
		expect(beat).toHaveBeenCalledOnce();
		heartbeat.heard(false);
		clock.advance(HEARTBEAT_INTERVAL_MS - 1);
		expect(beat).toHaveBeenCalledOnce();
		clock.advance(1);
		expect(beat).toHaveBeenCalledTimes(2);
		expect(dead).not.toHaveBeenCalled();
	});

	it("waits for the heartbeat's own answer when asked, and nothing else counts", () => {
		const answered = setUp();
		answered.heartbeat.check(true);
		answered.heartbeat.heard(false);
		answered.heartbeat.heard(true);
		answered.clock.advance(HEARTBEAT_ANSWER_MS);
		expect(answered.dead).not.toHaveBeenCalled();

		const unanswered = setUp();
		unanswered.heartbeat.check(true);
		unanswered.heartbeat.heard(false);
		unanswered.clock.advance(HEARTBEAT_ANSWER_MS);
		expect(unanswered.dead).toHaveBeenCalledOnce();
	});

	it("makes a wait under way wait for the heartbeat's own answer", () => {
		const { clock, beat, dead, heartbeat } = setUp();
		clock.advance(HEARTBEAT_INTERVAL_MS);
		heartbeat.check(true);
		expect(beat).toHaveBeenCalledOnce();
		heartbeat.heard(false);
		clock.advance(HEARTBEAT_ANSWER_MS);
		expect(dead).toHaveBeenCalledOnce();
	});

	it('does nothing once stopped', () => {
		const { clock, beat, dead, heartbeat } = setUp();
		clock.advance(HEARTBEAT_INTERVAL_MS);
		heartbeat.stop();
		clock.advance(HEARTBEAT_INTERVAL_MS * 4);
		expect(beat).toHaveBeenCalledOnce();
		expect(dead).not.toHaveBeenCalled();
	});
});
