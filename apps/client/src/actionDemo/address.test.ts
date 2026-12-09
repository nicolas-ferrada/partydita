import { describe, expect, it } from 'vitest';
import { actionDemoIn } from './address';

describe('actionDemoIn', () => {
	it('is asked for by ?actionDemo=1 alone', () => {
		expect(actionDemoIn('?actionDemo=1')).toBe(true);
		expect(actionDemoIn('?room=ABCD&actionDemo=1')).toBe(true);
		expect(actionDemoIn('')).toBe(false);
		expect(actionDemoIn('?actionDemo=0')).toBe(false);
		expect(actionDemoIn('?actionDemo')).toBe(false);
	});
});
