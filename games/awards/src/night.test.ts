import { describe, expect, it } from 'vitest';
import { translatorOf } from './fixtures';
import { nightLength, nightSummary } from './night';
import { en } from './texts/en';
import { es } from './texts/es';

const MINUTE = 60_000;
const SINCE = 1_767_218_400_000;

/** The night's length `minutes` and `extra` milliseconds after its start. */
const after = (minutes: number, extra = 0) => nightLength(SINCE, SINCE + minutes * MINUTE + extra);

describe('nightLength', () => {
	it('counts whole minutes from the night’s start to now, floored, as the production client', () => {
		expect(after(0)).toEqual({ hours: 0, minutes: 0 });
		expect(after(0, MINUTE - 1)).toEqual({ hours: 0, minutes: 0 });
		expect(after(59)).toEqual({ hours: 0, minutes: 59 });
		expect(after(59, MINUTE - 1)).toEqual({ hours: 0, minutes: 59 });
		expect(after(60)).toEqual({ hours: 1, minutes: 0 });
		expect(after(72)).toEqual({ hours: 1, minutes: 12 });
		expect(after(185)).toEqual({ hours: 3, minutes: 5 });
	});

	it('counts nothing with no start to count from: the clock not known yet, or behind it', () => {
		expect(nightLength(SINCE, null)).toEqual({ hours: 0, minutes: 0 });
		expect(nightLength(SINCE, SINCE - 5 * MINUTE)).toEqual({ hours: 0, minutes: 0 });
	});
});

describe('nightSummary', () => {
	const t = translatorOf(en);

	it('says how many games the night played, and for how long, in minutes under an hour', () => {
		expect(nightSummary(t, 7, after(0))).toBe('7 games in 0 min');
		expect(nightSummary(t, 7, after(59))).toBe('7 games in 59 min');
		expect(nightSummary(t, 7, after(60))).toBe('7 games in 1 h 0 min');
		expect(nightSummary(t, 12, after(72))).toBe('12 games in 1 h 12 min');
		expect(nightSummary(t, 1, after(5))).toBe('1 game in 5 min');
	});

	it('says it in Spanish with the Spanish texts, one game in the singular', () => {
		const said = translatorOf(es);
		expect(nightSummary(said, 12, after(72))).toBe(
			said('introSummary', { games: 12, time: said('durationHours', { h: 1, m: 12 }) }),
		);
		expect(nightSummary(said, 1, after(5))).toBe(
			said('introSummaryOne', { time: said('durationMinutes', { m: 5 }) }),
		);
		expect(es.introSummaryOne).not.toBe(es.introSummary);
	});
});
