// The thermal state that Discord's SDK reports, kept for whoever subscribes to it.
import type { Thermal, ThermalState } from '@partydita/core';

// In the SDK's order: each state's index is the number the SDK sends for it.
const STATES: readonly ThermalState[] = ['nominal', 'fair', 'serious', 'critical'];

/**
 * The state for a number the SDK sends, or undefined for its "unhandled" (-1) and for anything
 * else, such as a state from a newer SDK.
 */
export function thermalStateOf(value: unknown): ThermalState | undefined {
	return typeof value === 'number' && Number.isInteger(value) ? STATES[value] : undefined;
}

export interface ThermalReports {
	readonly thermal: Thermal;
	/** Takes each value the SDK sends for the state, and tells subscribers whenever it changes. */
	report(value: unknown): void;
}

export function createThermalReports(): ThermalReports {
	let state: ThermalState | undefined;
	const runs = new Set<(state: ThermalState | undefined) => void>();
	return {
		thermal: {
			subscribe(run) {
				// Its own entry, so that subscribing the same function twice ends only one of them.
				const entry = (value: ThermalState | undefined): void => run(value);
				runs.add(entry);
				entry(state);
				return () => {
					runs.delete(entry);
				};
			},
		},
		report(value) {
			const next = thermalStateOf(value);
			if (next === state) return;
			state = next;
			// A subscriber may end itself or another while they're called.
			for (const run of [...runs]) run(next);
		},
	};
}
