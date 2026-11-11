// What the readout says of how the page loaded, a line each: the time from the navigation to the
// first screen and to the plaza's first frame, the long tasks and the JS heap, with a dash for what
// the browser doesn't report.
import type { LoadReading } from './loads';
import type { Say } from './say';

/** Bytes in a megabyte. */
const MEGABYTE = 1_000_000;

/** The readout's lines on how the page loaded, from what the watch has seen. */
export function loadLines(
	{ firstScreen, plaza, longTasks, heap }: LoadReading,
	say: Say,
): string[] {
	const unknown = say('unknown');
	const seconds = (ms: number | null): string =>
		ms === null ? unknown : say('seconds', { seconds: Math.round(ms / 10) / 100 });
	const tasks =
		longTasks === null
			? say('longTasks', { count: unknown })
			: longTasks.count === 0
				? say('longTasks', { count: 0 })
				: say('longTasksLongest', { count: longTasks.count, ms: Math.round(longTasks.longest) });
	const size =
		heap === null
			? unknown
			: say('megabytes', { megabytes: Math.round((heap / MEGABYTE) * 10) / 10 });
	return [
		say('firstScreen', { time: seconds(firstScreen) }),
		say('plaza', { time: seconds(plaza) }),
		tasks,
		say('heap', { size }),
	];
}
