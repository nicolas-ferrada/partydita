import { describe, expect, it } from 'vitest';
import { beamGlow, beamReach, ENTRANCE, landsWithin } from './motion';

describe('beamReach', () => {
	it('comes down from the sky to the ground by the drop, and stays there', () => {
		expect(beamReach(-1)).toBe(0);
		expect(beamReach(0)).toBe(0);
		expect(beamReach(ENTRANCE.drop / 2)).toBeGreaterThan(0.5);
		expect(beamReach(ENTRANCE.drop)).toBe(1);
		expect(beamReach(ENTRANCE.length)).toBe(1);
	});

	it('only ever comes further down, slowing as it lands', () => {
		let last = 0;
		let step = Infinity;
		for (let t = 0.01; t <= ENTRANCE.drop; t += 0.01) {
			const now = beamReach(t);
			expect(now).toBeGreaterThanOrEqual(last);
			expect(now - last).toBeLessThanOrEqual(step + 1e-9);
			step = now - last;
			last = now;
		}
	});
});

describe('beamGlow', () => {
	it('is whole from the start until it fades, and none once it’s over or before it began', () => {
		expect(beamGlow(0)).toBe(1);
		expect(beamGlow(ENTRANCE.length - ENTRANCE.fade)).toBe(1);
		expect(beamGlow(ENTRANCE.length - ENTRANCE.fade / 2)).toBeCloseTo(0.5);
		expect(beamGlow(ENTRANCE.length)).toBe(0);
		expect(beamGlow(ENTRANCE.length + 1)).toBe(0);
		expect(beamGlow(-0.1)).toBe(0);
		expect(beamGlow(Number.NaN)).toBe(0);
	});

	it('fades without a jump', () => {
		let last = beamGlow(ENTRANCE.length - ENTRANCE.fade);
		for (let t = ENTRANCE.length - ENTRANCE.fade; t < ENTRANCE.length; t += 1 / 60) {
			const now = beamGlow(t);
			expect(now).toBeLessThanOrEqual(last);
			expect(last - now).toBeLessThan(0.06);
			last = now;
		}
	});
});

describe('landsWithin', () => {
	it('lands once, in the frame that reaches the drop', () => {
		const frame = 1 / 30;
		let lands = 0;
		for (let t = 0; t < ENTRANCE.length; t += frame) if (landsWithin(t, t + frame)) lands++;
		expect(lands).toBe(1);
		expect(landsWithin(0, ENTRANCE.drop)).toBe(true);
		expect(landsWithin(ENTRANCE.drop, ENTRANCE.drop + frame)).toBe(false);
	});
});
