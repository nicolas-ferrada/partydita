import { describe, expect, it } from 'vitest';
import { localTime, within, type LocalTime } from './calendar';

const at = (month: number, day: number, hour = 0, minute = 0): LocalTime => ({
	month,
	day,
	hour,
	minute,
});

describe('localTime', () => {
	it("reads the moment in the device's time zone, whichever it is", () => {
		// Built from the device's own calendar, so it reads back the same wherever the test runs.
		const ms = new Date(2026, 11, 31, 23, 59).getTime();
		expect(localTime(ms)).toEqual(at(12, 31, 23, 59));
	});

	it('names January 1', () => {
		expect(localTime(new Date(2027, 0, 1, 0, 0).getTime())).toEqual(at(1, 1));
	});
});

describe('within', () => {
	const december = { from: { month: 12, day: 1 }, until: { month: 12, day: 26 } };

	it('takes in its first moment and leaves out its last', () => {
		expect(within(at(12, 1), december)).toBe(true);
		expect(within(at(12, 25, 23, 59), december)).toBe(true);
		expect(within(at(12, 26), december)).toBe(false);
		expect(within(at(11, 30, 23, 59), december)).toBe(false);
	});

	it('runs across the year end when it ends before it starts', () => {
		const holidays = { from: { month: 12, day: 1 }, until: { month: 1, day: 7 } };
		expect(within(at(12, 31, 23, 59), holidays)).toBe(true);
		expect(within(at(1, 1), holidays)).toBe(true);
		expect(within(at(1, 6, 23, 59), holidays)).toBe(true);
		expect(within(at(1, 7), holidays)).toBe(false);
		expect(within(at(6, 15), holidays)).toBe(false);
		expect(within(at(11, 15), holidays)).toBe(false);
	});

	it('counts hours and minutes', () => {
		const night = { from: { month: 12, day: 31, hour: 20 }, until: { month: 1, day: 1, hour: 2 } };
		expect(within(at(12, 31, 19, 59), night)).toBe(false);
		expect(within(at(12, 31, 20), night)).toBe(true);
		expect(within(at(1, 1, 1, 59), night)).toBe(true);
		expect(within(at(1, 1, 2), night)).toBe(false);
		expect(within(at(12, 30, 22), night)).toBe(false);
	});

	it('takes in nothing when it ends where it starts', () => {
		const none = { from: { month: 3, day: 1 }, until: { month: 3, day: 1 } };
		expect(within(at(3, 1), none)).toBe(false);
		expect(within(at(9, 1), none)).toBe(false);
	});
});
