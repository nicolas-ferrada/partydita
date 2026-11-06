import { UNAVAILABLE, type Platform, type ThermalState } from '@partydita/core';
import type { Tier } from '@partydita/plaza';
import { describe, expect, it } from 'vitest';
import { capWhileHot } from './thermal';

/** A platform's thermal state, which the test reports as the platform would. */
function fakeThermal(first?: ThermalState) {
	let state = first;
	const runs = new Set<(state: ThermalState | undefined) => void>();
	const thermal: Platform['thermal'] = {
		available: true,
		subscribe(run) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
	};
	const report = (next: ThermalState | undefined): void => {
		state = next;
		for (const run of [...runs]) run(next);
	};
	return { thermal, report, subscribers: () => runs.size };
}

/** A plaza that records each cap put on its tier. */
function fakePlaza() {
	const caps: (Tier | null)[] = [];
	return { caps, capTier: (tier: Tier | null) => void caps.push(tier) };
}

describe('capWhileHot', () => {
	it('holds the low tier while the device runs serious or critical, and releases it below', () => {
		const { thermal, report } = fakeThermal();
		const plaza = fakePlaza();
		capWhileHot(thermal, plaza);
		for (const state of ['serious', 'critical', 'nominal', 'critical', 'fair'] as const) {
			report(state);
		}
		expect(plaza.caps).toEqual([null, 'low', null, 'low', null]);
	});

	it('caps a plaza at once when the device already runs hot', () => {
		const plaza = fakePlaza();
		capWhileHot(fakeThermal('critical').thermal, plaza);
		expect(plaza.caps).toEqual(['low']);
	});

	it('releases the low tier when the state turns unknown', () => {
		const { thermal, report } = fakeThermal('serious');
		const plaza = fakePlaza();
		capWhileHot(thermal, plaza);
		report(undefined);
		expect(plaza.caps).toEqual(['low', null]);
	});

	it('stops following the state once the plaza is let go', () => {
		const { thermal, report, subscribers } = fakeThermal();
		const plaza = fakePlaza();
		const stop = capWhileHot(thermal, plaza);
		stop();
		report('critical');
		expect(plaza.caps).toEqual([null]);
		expect(subscribers()).toBe(0);
	});

	it('never caps the plaza where the platform has no thermal state', () => {
		const plaza = fakePlaza();
		capWhileHot(UNAVAILABLE, plaza)();
		expect(plaza.caps).toEqual([]);
	});
});
