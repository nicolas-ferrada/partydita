import { describe, expect, it } from 'vitest';
import { CURSOR_STEP, directionOfKey, isPenKey, stepped } from './cursor';
import { SIDE } from './drawing';

describe('the pen without a pointer', () => {
	it('moves a step at a time, kept on the square', () => {
		expect(stepped([100, 100], 'right')).toEqual([100 + CURSOR_STEP, 100]);
		expect(stepped([100, 100], 'up')).toEqual([100, 100 - CURSOR_STEP]);
		expect(stepped([2, SIDE - 2], 'left')).toEqual([0, SIDE - 2]);
		expect(stepped([2, SIDE - 2], 'down')).toEqual([2, SIDE]);
	});

	it('moves by the arrows, and draws while Space or Enter is held', () => {
		expect(directionOfKey('ArrowDown')).toBe('down');
		expect(directionOfKey('a')).toBeUndefined();
		expect(isPenKey(' ')).toBe(true);
		expect(isPenKey('Enter')).toBe(true);
		expect(isPenKey('Escape')).toBe(false);
	});
});
