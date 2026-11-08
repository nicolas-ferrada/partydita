// Error reports from the page's start: its errors are caught at once, and once the first screen is
// painted, the reporter loads and sends them. Without the settings, neither happens.
import { catchErrors, type Report } from './catcher';
import type { ReportSettings } from './settings';

/** Makes the reporter, which reads the platform's name each time it sends a report. */
export type MakeReporter = (settings: ReportSettings, platform: () => string | undefined) => Report;

export interface ErrorReportsOptions {
	/** The page's window, whose errors are caught. */
	readonly target: EventTarget;
	readonly settings: ReportSettings | undefined;
	/** Settles once the first screen has been painted. */
	readonly afterPaint: () => Promise<void>;
	/** Fetches the reporter's code. */
	readonly load: () => Promise<MakeReporter>;
}

export interface ErrorReports {
	/** Names the platform (`Platform.id`) in the reports sent from now on. */
	setPlatform(id: string): void;
}

export function startErrorReports({
	target,
	settings,
	afterPaint,
	load,
}: ErrorReportsOptions): ErrorReports {
	let platform: string | undefined;
	if (settings) {
		const catcher = catchErrors(target);
		afterPaint()
			.then(load)
			.then((makeReporter) => catcher.handOver(makeReporter(settings, () => platform)))
			.catch(() => {
				// The reporter didn't load, as when the connection drops: the page goes on without it.
			});
	}
	return {
		setPlatform(id) {
			platform = id;
		},
	};
}
