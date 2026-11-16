import { describe, expect, it } from 'vitest';
import { plazaClock, plazaDateIn } from './plazaDate';

describe('plazaDateIn', () => {
	it("reads a day, at its start, in the device's time zone", () => {
		expect(plazaDateIn('?plazaDate=2026-12-20')).toBe(new Date(2026, 11, 20).getTime());
	});

	it('reads an hour and a minute too', () => {
		expect(plazaDateIn('?room=ABCD&plazaDate=2026-12-31T22:30')).toBe(
			new Date(2026, 11, 31, 22, 30).getTime(),
		);
	});

	it('reads nothing without one, or from what is no date', () => {
		expect(plazaDateIn('')).toBeUndefined();
		expect(plazaDateIn('?room=ABCD')).toBeUndefined();
		expect(plazaDateIn('?plazaDate=tomorrow')).toBeUndefined();
		expect(plazaDateIn('?plazaDate=2026-12-20T9:00')).toBeUndefined();
		expect(plazaDateIn('?plazaDate=2026-12-20%20extra')).toBeUndefined();
	});

	it("reads nothing from a day or an hour the calendar doesn't have", () => {
		expect(plazaDateIn('?plazaDate=2026-02-30')).toBeUndefined();
		expect(plazaDateIn('?plazaDate=2026-13-01')).toBeUndefined();
		expect(plazaDateIn('?plazaDate=2026-12-20T24:00')).toBeUndefined();
		expect(plazaDateIn('?plazaDate=2026-12-20T10:60')).toBeUndefined();
	});
});

describe('plazaClock', () => {
	it('is the clock it was given, where the address names no date', () => {
		const now = (): number => 1_000;
		expect(plazaClock('?room=ABCD', now)).toBe(now);
	});

	it('starts at the date the address names, and runs on from there', () => {
		let time = 5_000;
		const clock = plazaClock('?plazaDate=2026-12-31T23:59', () => time);
		const start = new Date(2026, 11, 31, 23, 59).getTime();
		expect(clock()).toBe(start);
		time += 90_000;
		expect(clock()).toBe(start + 90_000);
	});
});
