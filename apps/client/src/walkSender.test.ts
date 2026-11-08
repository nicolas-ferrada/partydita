import type { Timers } from '@partydita/core';
import { WALK_INTERVAL_MS, type Walk } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createWalkSender } from './walkSender';

/** Timers that run only when the test moves the time on, each at the time it's due. */
function fakeClock() {
	let now = 1_000;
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
		pending: () => due.size,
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
	};
}

const at = (x: number): Walk => ({ pos: [x, 0] });

/** A sender whose walks the room takes while `inRoom` says so, with each one and when it went. */
function setup() {
	const clock = fakeClock();
	const sent: { readonly walk: Walk; readonly at: number }[] = [];
	const room = { in: true };
	const sender = createWalkSender({
		send: (walk) => {
			if (!room.in) return false;
			sent.push({ walk, at: clock.now() });
			return true;
		},
		timers: clock.timers,
		now: clock.now,
	});
	return { clock, sent, room, sender };
}

describe('createWalkSender', () => {
	it('sends the first walk at once', () => {
		const { sender, sent } = setup();
		sender.tell(at(1));
		expect(sent).toEqual([{ walk: at(1), at: 1_000 }]);
	});

	it('never sends faster than the room takes, and the latest always goes out', () => {
		const { sender, sent, clock } = setup();
		sender.tell(at(1));
		clock.advance(50);
		sender.tell(at(2));
		clock.advance(50);
		sender.tell(at(3));
		clock.advance(50);
		sender.tell(at(4));
		expect(sent.map(({ walk }) => walk)).toEqual([at(1)]);
		clock.advance(WALK_INTERVAL_MS);
		expect(sent).toEqual([
			{ walk: at(1), at: 1_000 },
			{ walk: at(4), at: 1_000 + WALK_INTERVAL_MS },
		]);
	});

	it('keeps the pace through a stream of changes', () => {
		const { sender, sent, clock } = setup();
		for (let i = 0; i < 40; i++) {
			sender.tell(at(i));
			clock.advance(30);
		}
		clock.advance(WALK_INTERVAL_MS);
		const times = sent.map(({ at }) => at);
		for (let i = 1; i < times.length; i++) {
			expect(times[i]! - times[i - 1]!).toBeGreaterThanOrEqual(WALK_INTERVAL_MS);
		}
		expect(sent.at(-1)?.walk).toEqual(at(39));
	});

	it('sends a walk that comes after a quiet while at once', () => {
		const { sender, sent, clock } = setup();
		sender.tell(at(1));
		clock.advance(WALK_INTERVAL_MS * 3);
		sender.tell(at(2));
		expect(sent.at(-1)).toEqual({ walk: at(2), at: 1_000 + WALK_INTERVAL_MS * 3 });
	});

	it('sends nothing while nothing is told, as while the player stands still', () => {
		const { sender, sent, clock } = setup();
		sender.tell(at(1));
		clock.advance(60_000);
		expect(sent).toHaveLength(1);
		expect(clock.pending()).toBe(0);
	});

	it('sends the latest walk once more when the room forgot it, at the pace it takes', () => {
		const { sender, sent, clock } = setup();
		sender.tell(at(1));
		clock.advance(100);
		sender.again();
		sender.again();
		expect(sent).toHaveLength(1);
		clock.advance(WALK_INTERVAL_MS);
		expect(sent).toEqual([
			{ walk: at(1), at: 1_000 },
			{ walk: at(1), at: 1_000 + WALK_INTERVAL_MS },
		]);
		clock.advance(60_000);
		expect(sent).toHaveLength(2);
	});

	it('drops a walk the room could not take, and sends the latest when it is in again', () => {
		const { sender, sent, room, clock } = setup();
		room.in = false;
		sender.tell(at(1));
		clock.advance(100);
		sender.tell(at(2));
		clock.advance(60_000);
		expect(sent).toEqual([]);
		room.in = true;
		sender.again();
		expect(sent).toEqual([{ walk: at(2), at: 1_000 + 60_100 }]);
	});

	it('sends nothing again before any walk is told', () => {
		const { sender, sent, clock } = setup();
		sender.again();
		clock.advance(60_000);
		expect(sent).toEqual([]);
	});

	it('sends nothing more once it forgets, not even again', () => {
		const { sender, sent, clock } = setup();
		sender.tell(at(1));
		sender.tell(at(2));
		sender.forget();
		clock.advance(60_000);
		sender.again();
		expect(sent.map(({ walk }) => walk)).toEqual([at(1)]);
		expect(clock.pending()).toBe(0);
	});

	it('keeps the pace across a forgotten walk', () => {
		const { sender, sent, clock } = setup();
		sender.tell(at(1));
		sender.forget();
		clock.advance(100);
		sender.tell(at(2));
		expect(sent).toHaveLength(1);
		clock.advance(WALK_INTERVAL_MS);
		expect(sent.at(-1)).toEqual({ walk: at(2), at: 1_000 + WALK_INTERVAL_MS });
	});
});
