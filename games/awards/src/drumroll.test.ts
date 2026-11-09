import { describe, expect, it } from 'vitest';
import { DRUM_BEATS, drumrollOf } from './drumroll';

// An award shown at 20 s on the server's clock, its winners at 22.5 s: the production client's
// drumroll, whose beats fall at 0, 650, 1150, 1550, 1850, 2080, 2250 and 2380 ms.
const SHOWN = 20_000;
const REVEAL = 22_500;
const AWARD = { shownAt: SHOWN, revealAt: REVEAL };
const BEATS_MS = [0, 650, 1150, 1550, 1850, 2080, 2250, 2380];

describe('drumrollOf', () => {
	it('spreads the production client’s beats over the view’s own drumroll', () => {
		expect(DRUM_BEATS.map((share) => share * (REVEAL - SHOWN))).toEqual(BEATS_MS);
	});

	it('hears each beat from its own moment on, and not a millisecond before', () => {
		for (const [i, at] of BEATS_MS.entries()) {
			const before = drumrollOf(AWARD, SHOWN + at - 1);
			const on = drumrollOf(AWARD, SHOWN + at);
			expect(before.beats, `${at} ms`).toBe(i);
			expect(on.beats, `${at} ms`).toBe(i + 1);
			expect(on.revealed, `${at} ms`).toBe(false);
			// What comes next: the beat after it, or the reveal after the last one.
			expect(before.next, `${at} ms`).toBe(SHOWN + at);
			expect(on.next, `${at} ms`).toBe(SHOWN + (BEATS_MS[i + 1] ?? REVEAL - SHOWN));
		}
	});

	it('beats faster and faster', () => {
		const gaps = BEATS_MS.slice(1).map((at, i) => at - (BEATS_MS[i] ?? 0));
		expect(gaps).toEqual([...gaps].sort((a, b) => b - a));
		expect(new Set(gaps).size).toBe(gaps.length);
	});

	it('mid-roll, counts the beats already past, as a screen that comes in then', () => {
		expect(drumrollOf(AWARD, SHOWN + 1_300)).toEqual({
			beats: 3,
			revealed: false,
			next: SHOWN + 1_550,
		});
		expect(drumrollOf(AWARD, SHOWN + 2_400)).toEqual({
			beats: BEATS_MS.length,
			revealed: false,
			next: REVEAL,
		});
	});

	it('reveals the winners at the view’s reveal, and from then on, with nothing left to wait for', () => {
		expect(drumrollOf(AWARD, REVEAL - 1).revealed).toBe(false);
		for (const now of [REVEAL, REVEAL + 1, REVEAL + 60_000]) {
			expect(drumrollOf(AWARD, now), String(now)).toEqual({
				beats: BEATS_MS.length,
				revealed: true,
				next: null,
			});
		}
	});

	it('hears nothing before the award shows, and waits for its first beat', () => {
		expect(drumrollOf(AWARD, SHOWN - 500)).toEqual({ beats: 0, revealed: false, next: SHOWN });
	});

	it('follows the view’s own times, whatever the drumroll’s length', () => {
		// Twice as long: each beat twice as far from the start.
		const long = { shownAt: SHOWN, revealAt: SHOWN + 5_000 };
		expect(drumrollOf(long, SHOWN + 1_299).beats).toBe(1);
		expect(drumrollOf(long, SHOWN + 1_300).beats).toBe(2);
		expect(drumrollOf(long, SHOWN + 4_999).revealed).toBe(false);
		expect(drumrollOf(long, SHOWN + 5_000).revealed).toBe(true);
		// None at all: the winners at once.
		expect(drumrollOf({ shownAt: SHOWN, revealAt: SHOWN }, SHOWN).revealed).toBe(true);
	});

	it('reveals nothing before the server’s clock is known, and hears no beat', () => {
		expect(drumrollOf(AWARD, null)).toEqual({ beats: 0, revealed: false, next: SHOWN });
	});
});
