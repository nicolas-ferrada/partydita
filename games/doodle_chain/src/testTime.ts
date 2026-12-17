// Timers and a server's clock for the tests, which move only when a test moves the time on, each
// timer at its own time, those set meanwhile included.
import type { Timers } from '@partydita/game-kit';

export function fakeTime(start = 1_000_000) {
	let now = start;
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
	return {
		timers,
		clock: { now: () => now },
		now: () => now,
		advance(ms: number) {
			const end = now + ms;
			for (;;) {
				const next = [...due].sort(([, a], [, b]) => a.at - b.at)[0];
				if (next === undefined || next[1].at > end) break;
				due.delete(next[0]);
				now = Math.max(now, next[1].at);
				next[1].run();
			}
			now = end;
		},
	};
}
