// A recent game's when and place, in English and Spanish, the Spanish built from its locale file's
// keys: today and yesterday by the device's calendar, with the time on a 24-hour clock; an older
// one by its day and month, in the language's short form; and the place as the server sent it, or
// none where the player scored nothing.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { I18n } from '@partydita/ui';
import { describe, expect, it } from 'vitest';
import { endedWhen, placeLine } from './recent';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

/** A moment on the device's own clock, in milliseconds since the epoch. */
const at = (month: number, day: number, hour: number, minute: number): number =>
	new Date(2026, month - 1, day, hour, minute).getTime();

describe.each(LOCALES)('when a recent game ended, in %s', (locale) => {
	const i18n = i18nIn(locale);
	const t = translator(locale);
	const now = at(11, 10, 23, 40);

	it('says today with its time', () => {
		expect(endedWhen(i18n, at(11, 10, 21, 5), now)).toBe(t('profile.today', { time: '21:05' }));
		expect(endedWhen(i18n, at(11, 10, 0, 0), now)).toBe(t('profile.today', { time: '00:00' }));
		expect(endedWhen(i18n, at(11, 10, 9, 5), now)).toBe(t('profile.today', { time: '09:05' }));
	});

	it('says yesterday with its time, by the calendar and not 24 hours back', () => {
		expect(endedWhen(i18n, at(11, 9, 21, 5), now)).toBe(t('profile.yesterday', { time: '21:05' }));
		// Ten minutes before, but the day before.
		expect(endedWhen(i18n, at(11, 9, 23, 55), at(11, 10, 0, 5))).toBe(
			t('profile.yesterday', { time: '23:55' }),
		);
		// Across a month's end.
		expect(endedWhen(i18n, at(11, 30, 22, 0), at(12, 1, 8, 0))).toBe(
			t('profile.yesterday', { time: '22:00' }),
		);
	});

	it('says an older day by its day and month, in the language’s short form', () => {
		const older = at(11, 8, 21, 5);
		const shortForm = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' });
		expect(endedWhen(i18n, older, now)).toBe(shortForm.format(older));
		expect(endedWhen(i18n, older, now)).toContain('8');
		expect(endedWhen(i18n, older, now)).not.toContain('21:05');
	});

	it('says the place as the server sent it, or none, with how many played', () => {
		expect(placeLine(i18n, { place: 1, players: 4 })).toBe(
			t('profile.place', { place: 1, players: 4 }),
		);
		expect(placeLine(i18n, { place: 3, players: 12 })).toBe(
			t('profile.place', { place: 3, players: 12 }),
		);
		expect(placeLine(i18n, { place: null, players: 4 })).toBe(t('profile.noPlace', { players: 4 }));
		expect(placeLine(i18n, { place: null, players: 1 })).toBe(t('profile.noPlaceOne'));
	});
});

describe('when and where, in English', () => {
	const i18n = i18nIn('en');

	it('reads as the production client writes them', () => {
		const now = at(11, 10, 23, 40);
		expect(endedWhen(i18n, at(11, 10, 21, 5), now)).toBe('today 21:05');
		expect(endedWhen(i18n, at(11, 9, 21, 5), now)).toBe('yesterday 21:05');
		expect(endedWhen(i18n, at(11, 8, 21, 5), now)).toBe('Nov 8');
		expect(placeLine(i18n, { place: 1, players: 4 })).toBe('#1 of 4');
		expect(placeLine(i18n, { place: null, players: 4 })).toBe('no points · 4 players');
		expect(placeLine(i18n, { place: null, players: 1 })).toBe('no points · 1 player');
	});
});

describe('the place, in Spanish', () => {
	it('is an ordinal, the language’s way', () => {
		expect(placeLine(i18nIn('es'), { place: 1, players: 4 })).toMatch(/^1\.º /);
	});
});
