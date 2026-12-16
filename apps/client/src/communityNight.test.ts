import { UNAVAILABLE, type Platform } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import {
	closedMark,
	createNightCloses,
	NIGHT_CLOSED_KEY,
	nightBubble,
	nightPhase,
	nightWhen,
	type NightBubble,
} from './communityNight';

// Friday 2026-12-18 at 23:00 UTC, 20:00 in Santiago, for three hours.
const AT = Date.UTC(2026, 11, 18, 23, 0);
const ENDS = AT + 3 * 3_600_000;
const NIGHT = { at: AT, ends: ENDS };
const HOUR = 3_600_000;

/** A device's storage the test reads, which may be full. */
function memory(kept: Record<string, string> = {}, full = false): Platform['storage'] {
	return {
		available: true,
		get: (key) => kept[key],
		set: (key, value) => {
			if (full) return false;
			kept[key] = value;
			return true;
		},
	};
}

/** What a store said, in order. */
function heard(closes: ReturnType<typeof createNightCloses>): (string | undefined)[] {
	const said: (string | undefined)[] = [];
	closes.subscribe((closed) => said.push(closed));
	return said;
}

describe('nightPhase', () => {
	it('is upcoming before the night starts, now from its start, and nothing from its end', () => {
		expect(nightPhase(NIGHT, AT - 7 * 24 * HOUR)).toBe('upcoming');
		expect(nightPhase(NIGHT, AT - 1)).toBe('upcoming');
		expect(nightPhase(NIGHT, AT)).toBe('now');
		expect(nightPhase(NIGHT, ENDS - 1)).toBe('now');
		expect(nightPhase(NIGHT, ENDS)).toBeUndefined();
		expect(nightPhase(NIGHT, ENDS + HOUR)).toBeUndefined();
	});

	it('is nothing without a night, or before the server’s clock is known', () => {
		expect(nightPhase(undefined, AT)).toBeUndefined();
		expect(nightPhase(NIGHT, null)).toBeUndefined();
	});
});

describe('nightBubble', () => {
	it('shows the night in its phase, by its start', () => {
		expect(nightBubble(NIGHT, 'upcoming', undefined)).toEqual({ phase: 'upcoming', at: AT });
		expect(nightBubble(NIGHT, 'now', undefined)).toEqual({ phase: 'now', at: AT });
	});

	it('shows nothing without a night, or out of its phases', () => {
		expect(nightBubble(undefined, 'upcoming', undefined)).toBeUndefined();
		expect(nightBubble(NIGHT, undefined, undefined)).toBeUndefined();
	});

	it('stays closed in the phase it was closed in, and shows once more as the night starts', () => {
		const closed = closedMark({ phase: 'upcoming', at: AT });
		expect(nightBubble(NIGHT, 'upcoming', closed)).toBeUndefined();
		expect(nightBubble(NIGHT, 'now', closed)).toEqual({ phase: 'now', at: AT });
		expect(nightBubble(NIGHT, 'now', closedMark({ phase: 'now', at: AT }))).toBeUndefined();
	});

	it('shows another night, whatever was closed of the last one', () => {
		const next = { at: AT + 28 * 24 * HOUR, ends: ENDS + 28 * 24 * HOUR };
		for (const phase of ['upcoming', 'now'] as const) {
			const closed = closedMark({ phase, at: AT });
			expect(nightBubble(next, 'upcoming', closed)).toEqual({ phase: 'upcoming', at: next.at });
			expect(nightBubble(next, 'now', closed)).toEqual({ phase: 'now', at: next.at });
		}
	});
});

describe('nightWhen', () => {
	// Some engines put a narrow space before "PM": it reads the same.
	const spaced = (text: string) => text.replace(/\s/g, ' ');

	it('says the weekday, day, month and time in the player’s language and time zone', () => {
		expect(spaced(nightWhen('en', AT, 'America/Santiago'))).toBe('Fri, Dec 18, 8:00 PM');
		expect(nightWhen('es', AT, 'America/Santiago')).toBe('vie, 18 dic, 20:00');
		expect(nightWhen('pt', AT, 'America/Sao_Paulo')).toBe('sex., 18 de dez., 20:00');
	});

	it('moves with the time zone, the day included', () => {
		expect(nightWhen('es', AT, 'UTC')).toBe('vie, 18 dic, 23:00');
		expect(spaced(nightWhen('en', AT, 'America/Los_Angeles'))).toBe('Fri, Dec 18, 3:00 PM');
		expect(nightWhen('es', AT, 'Europe/Madrid')).toBe('sáb, 19 dic, 0:00');
	});

	it('takes the device’s time zone where none is given', () => {
		const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
		expect(nightWhen('es', AT)).toBe(nightWhen('es', AT, device));
	});
});

describe('createNightCloses', () => {
	const upcoming: NightBubble = { phase: 'upcoming', at: AT };
	const now: NightBubble = { phase: 'now', at: AT };

	it('keeps the last close on the device, for the next page', () => {
		const kept: Record<string, string> = {};
		const closes = createNightCloses(memory(kept));
		const said = heard(closes);
		closes.close(upcoming);
		closes.close(upcoming);
		closes.close(now);
		expect(said).toEqual([undefined, closedMark(upcoming), closedMark(now)]);
		expect(kept[NIGHT_CLOSED_KEY]).toBe(closedMark(now));
		expect(heard(createNightCloses(memory(kept)))).toEqual([closedMark(now)]);
	});

	it('closes for the page’s life where the device can’t keep it', () => {
		for (const storage of [UNAVAILABLE, memory({}, true)]) {
			const closes = createNightCloses(storage);
			closes.close(upcoming);
			expect(heard(closes)).toEqual([closedMark(upcoming)]);
			expect(heard(createNightCloses(storage))).toEqual([undefined]);
		}
	});

	it('stops telling a run that unsubscribed', () => {
		const closes = createNightCloses(memory());
		const said: (string | undefined)[] = [];
		const stop = closes.subscribe((closed) => said.push(closed));
		stop();
		closes.close(upcoming);
		expect(said).toEqual([undefined]);
	});
});
