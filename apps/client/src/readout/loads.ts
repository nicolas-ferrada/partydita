// The test build's watch of how the page loaded, for its readout: when the first screen and the
// plaza's first frame were drawn, the long tasks seen where the browser reports them, and the JS
// heap where it tells it.

/** A task that held the page's main thread for over 50 ms, as the browser reports it. */
interface LongTask {
	readonly duration: number;
}

/** What the watch needs of the page: its clock, its heap and its observer of long tasks. */
export interface LoadPage {
	readonly performance: {
		/** Milliseconds from the navigation's start. */
		now(): number;
		/** Chromium's alone. */
		readonly memory?: { readonly usedJSHeapSize: number };
	};
	readonly PerformanceObserver?: {
		readonly supportedEntryTypes?: readonly string[];
		new (report: (list: { getEntries(): readonly LongTask[] }) => void): {
			observe(options: { type: 'longtask'; buffered: boolean }): void;
		};
	};
}

/** What the watch has seen so far. */
export interface LoadReading {
	/** Milliseconds from the navigation's start until the first screen was drawn, or null before. */
	readonly firstScreen: number | null;
	/** Milliseconds from the navigation's start until the plaza's first frame, or null before. */
	readonly plaza: number | null;
	/**
	 * How many long tasks there were since the navigation, and the longest's milliseconds, or null
	 * where the browser doesn't report them.
	 */
	readonly longTasks: { readonly count: number; readonly longest: number } | null;
	/** The bytes the JS heap holds, or null where the browser doesn't tell. */
	readonly heap: number | null;
}

export interface LoadWatch {
	/** Notes that the first screen was drawn now, the first time it's called. */
	readonly firstScreenDrawn: () => void;
	/** Notes that the plaza's first frame was drawn now, the first time it's called. */
	readonly plazaDrawn: () => void;
	read(): LoadReading;
}

/**
 * Starts watching `page`'s long tasks, those since the navigation included, which the browser keeps
 * for an observer that comes later.
 */
export function watchLoads(page: LoadPage): LoadWatch {
	let firstScreen: number | null = null;
	let plaza: number | null = null;
	let longTasks: { count: number; longest: number } | null = null;
	const Observer = page.PerformanceObserver;
	if (Observer?.supportedEntryTypes?.includes('longtask')) {
		const seen = { count: 0, longest: 0 };
		longTasks = seen;
		new Observer((list) => {
			for (const { duration } of list.getEntries()) {
				seen.count += 1;
				seen.longest = Math.max(seen.longest, duration);
			}
		}).observe({ type: 'longtask', buffered: true });
	}
	return {
		firstScreenDrawn: () => {
			firstScreen ??= page.performance.now();
		},
		plazaDrawn: () => {
			plaza ??= page.performance.now();
		},
		read: () => ({
			firstScreen,
			plaza,
			longTasks: longTasks && { ...longTasks },
			heap: page.performance.memory?.usedJSHeapSize ?? null,
		}),
	};
}
