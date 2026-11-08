// Crash reports, sent through the server's relay, which speaks Sentry's envelope protocol: a
// Sentry SDK sends them by itself.

/**
 * The DSN to give the SDK: the page's origin, which keeps reports on it inside the Activity too,
 * with the public key and the project number from the app's configuration. No session is sent:
 * a report can come before a sign-in.
 */
export function errorReportsDsn(origin: string, publicKey: string, project: string): string {
	const dsn = new URL(`/api/errors/${encodeURIComponent(project)}`, origin);
	dsn.username = publicKey;
	return dsn.href;
}

/**
 * The relay's errors, besides the tracker's own answers that the SDK obeys:
 * - `not_found`: a wrong project, or an environment that takes no reports;
 * - `too_large`: the envelope is too big;
 * - `too_many_reports`: too many reports from this network for now. Drop them;
 * - `errors_unreachable`: the tracker didn't answer.
 */
export const ERROR_REPORT_ERROR_CODES = [
	'not_found',
	'too_large',
	'too_many_reports',
	'errors_unreachable',
] as const;

export type ErrorReportErrorCode = (typeof ERROR_REPORT_ERROR_CODES)[number];
