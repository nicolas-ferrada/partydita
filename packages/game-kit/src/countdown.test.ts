import { describe, expect, it } from 'vitest';
import { minutesAndSeconds, msLeft, secondsLeft, steadySeconds } from './countdown';

describe('secondsLeft', () => {
	it('counts whole seconds up to the deadline, rounded up, and 0 past it', () => {
		expect(secondsLeft(10_000, 0)).toBe(10);
		expect(secondsLeft(10_000, 1)).toBe(10);
		expect(secondsLeft(10_000, 9_001)).toBe(1);
		expect(secondsLeft(10_000, 10_000)).toBe(0);
		expect(secondsLeft(10_000, 12_000)).toBe(0);
	});

	it('shows nothing without a deadline, or before the server’s clock is known', () => {
		expect(secondsLeft(null, 0)).toBeNull();
		expect(secondsLeft(10_000, null)).toBeNull();
	});
});

describe('msLeft', () => {
	it('counts the milliseconds left, below 0 once past', () => {
		expect(msLeft(10_000, 8_500)).toBe(1_500);
		expect(msLeft(10_000, 10_500)).toBe(-500);
		expect(msLeft(null, 0)).toBeNull();
		expect(msLeft(10_000, null)).toBeNull();
	});
});

describe('minutesAndSeconds', () => {
	it('writes whole seconds as a big countdown shows them', () => {
		expect(minutesAndSeconds(42)).toBe('0:42');
		expect(minutesAndSeconds(65)).toBe('1:05');
		expect(minutesAndSeconds(120)).toBe('2:00');
		expect(minutesAndSeconds(0)).toBe('0:00');
	});
});

describe('steadySeconds', () => {
	it('pads the seconds to two digits’ width with figure spaces, so a line keeps its width', () => {
		expect(steadySeconds(10)).toBe('10');
		expect(steadySeconds(9)).toBe(' 9');
		expect(steadySeconds(0)).toBe(' 0');
		expect(steadySeconds(9).length).toBe(steadySeconds(10).length);
	});

	it('writes more digits as they are, and never a part of a second nor below 0', () => {
		expect(steadySeconds(120)).toBe('120');
		expect(steadySeconds(4.6)).toBe(' 4');
		expect(steadySeconds(-1)).toBe(' 0');
		expect(steadySeconds(7, 3)).toBe('  7');
	});
});
