import type { ThermalState } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { createThermalReports, thermalStateOf } from './thermal';

describe('thermalStateOf', () => {
	it('names each state the SDK numbers', () => {
		expect([0, 1, 2, 3].map(thermalStateOf)).toEqual(['nominal', 'fair', 'serious', 'critical']);
	});

	it('knows no state for the SDK’s unhandled one, or for any other value, and never throws', () => {
		for (const value of [-1, 4, 1.5, Number.NaN, '2', null, undefined, {}]) {
			expect(thermalStateOf(value)).toBeUndefined();
		}
	});
});

describe('createThermalReports', () => {
	/** The states a subscriber is called with. */
	function subscribed() {
		const reports = createThermalReports();
		const states: (ThermalState | undefined)[] = [];
		reports.thermal.subscribe((state) => states.push(state));
		return { ...reports, states };
	}

	it('calls a subscriber at once, with no state before any report', () => {
		expect(subscribed().states).toEqual([undefined]);
	});

	it('calls subscribers with each new state, and only when it changes', () => {
		const { report, states } = subscribed();
		for (const value of [2, 2, 3, -1, 9, 0, 1]) report(value);
		expect(states).toEqual([undefined, 'serious', 'critical', undefined, 'nominal', 'fair']);
	});

	it('calls a late subscriber with the latest state', () => {
		const { thermal, report } = createThermalReports();
		report(3);
		const states: (ThermalState | undefined)[] = [];
		thermal.subscribe((state) => states.push(state));
		expect(states).toEqual(['critical']);
	});

	it('stops calling a subscriber that ended, and only that one', () => {
		const { thermal, report } = createThermalReports();
		const states: (ThermalState | undefined)[] = [];
		const run = (state: ThermalState | undefined) => states.push(state);
		const stop = thermal.subscribe(run);
		thermal.subscribe(run);
		stop();
		report(2);
		expect(states).toEqual([undefined, undefined, 'serious']);
	});
});
