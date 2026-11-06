import { describe, expect, it } from 'vitest';
import { createFrameMeter } from './frameMeter';

describe('createFrameMeter', () => {
	it('starts with nothing drawn', () => {
		const meter = createFrameMeter();
		expect(meter.drawn).toBe(0);
		expect(meter.perSecond(0)).toBe(0);
	});

	it('counts sixty frames a second at 60 Hz', () => {
		const meter = createFrameMeter();
		for (let i = 0; i < 120; i++) meter.record(i * (1000 / 60));
		expect(meter.drawn).toBe(120);
		expect(meter.perSecond(119 * (1000 / 60) + 5)).toBe(60);
	});

	it('drops the frames older than a second', () => {
		const meter = createFrameMeter();
		meter.record(0);
		meter.record(500);
		expect(meter.perSecond(999)).toBe(2);
		expect(meter.perSecond(1000)).toBe(1);
		expect(meter.perSecond(1500)).toBe(0);
	});

	it('keeps counting the frames drawn in all after a still second', () => {
		const meter = createFrameMeter();
		meter.record(0);
		meter.record(5000);
		expect(meter.drawn).toBe(2);
		expect(meter.perSecond(5000)).toBe(1);
	});
});
