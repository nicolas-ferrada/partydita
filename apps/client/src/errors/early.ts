// The entry's first module, so that it runs before the others: where the build is set up for error
// reports, the page's errors are caught from here on, and the reporter loads once the first screen
// is painted.
import { afterPaint } from '../paint';
import { reportSettings } from './settings';
import { startErrorReports } from './start';

export const errorReports = startErrorReports({
	target: window,
	settings: reportSettings(
		{
			key: import.meta.env.VITE_ERROR_REPORTS_KEY,
			project: import.meta.env.VITE_ERROR_REPORTS_PROJECT,
			environment: import.meta.env.VITE_ERROR_REPORTS_ENVIRONMENT,
		},
		__BUILD_COMMIT__,
	),
	afterPaint,
	// A chunk of its own, so the reporter adds nothing to the entry but what catches the errors.
	load: async () => (await import('./reporter')).browserReporter,
});
