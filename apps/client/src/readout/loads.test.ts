import { describe, expect, it } from 'vitest';
import { watchLoads, type LoadPage } from './loads';

type Report = (list: { getEntries(): readonly { readonly duration: number }[] }) => void;

/** A page whose clock reads `now`, with long tasks reported where `types` names them. */
function fakePage({
	types,
	heap,
}: {
	types?: readonly string[];
	heap?: number;
}): LoadPage & { now: number; report: (...durations: number[]) => void; observed: unknown[] } {
	let callback: Report | undefined;
	const observed: unknown[] = [];
	const observer = (supported: readonly string[]) =>
		class {
			static readonly supportedEntryTypes = supported;
			constructor(report: Report) {
				callback = report;
			}
			observe(options: unknown): void {
				observed.push(options);
			}
		};
	const page = {
		now: 0,
		observed,
		report: (...durations: number[]) =>
			callback?.({ getEntries: () => durations.map((duration) => ({ duration })) }),
		performance: {
			now: () => page.now,
			...(heap === undefined ? {} : { memory: { usedJSHeapSize: heap } }),
		},
		...(types === undefined ? {} : { PerformanceObserver: observer(types) }),
	};
	return page;
}

describe('watchLoads', () => {
	it('keeps when the first screen and the plaza were first drawn, from the navigation', () => {
		const page = fakePage({});
		const loads = watchLoads(page);
		expect(loads.read()).toMatchObject({ firstScreen: null, plaza: null });
		page.now = 412.5;
		loads.firstScreenDrawn();
		page.now = 2380;
		loads.plazaDrawn();
		page.now = 9000;
		loads.firstScreenDrawn();
		loads.plazaDrawn();
		expect(loads.read()).toMatchObject({ firstScreen: 412.5, plaza: 2380 });
	});

	it('counts the long tasks the browser reports, from before it started, and the longest', () => {
		const page = fakePage({ types: ['paint', 'longtask'] });
		const loads = watchLoads(page);
		expect(page.observed).toEqual([{ type: 'longtask', buffered: true }]);
		expect(loads.read().longTasks).toEqual({ count: 0, longest: 0 });
		page.report(120, 74.2);
		page.report(51);
		expect(loads.read().longTasks).toEqual({ count: 3, longest: 120 });
	});

	it('says nothing of long tasks where the browser reports none of them', () => {
		expect(watchLoads(fakePage({ types: ['paint', 'resource'] })).read().longTasks).toBeNull();
		expect(watchLoads(fakePage({})).read().longTasks).toBeNull();
	});

	it('reads the JS heap where the browser tells it, and nothing where it doesn’t', () => {
		expect(watchLoads(fakePage({ heap: 23_400_000 })).read().heap).toBe(23_400_000);
		expect(watchLoads(fakePage({})).read().heap).toBeNull();
	});
});
