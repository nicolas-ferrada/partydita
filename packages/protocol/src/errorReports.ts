// Crash reports, sent through the server's relay, which takes them to the error tracker without the
// player's IP. The relay speaks Sentry's envelope protocol: an envelope holds one event, which may
// carry only the fields below. It isn't an ApiRequest: its body is an envelope rather than JSON,
// and what it answers is the tracker's own, apart from the errors below.

/** The version of the Sentry protocol the envelope is written in. */
const SENTRY_VERSION = '7';

/**
 * The relay's errors, besides the tracker's own answers:
 * - `not_found`: a wrong project, or an environment that takes no reports;
 * - `too_large`: the envelope is too big;
 * - `too_many_reports`: too many reports from this network for now. Drop them, never retry;
 * - `errors_unreachable`: the tracker didn't answer.
 */
export const ERROR_REPORT_ERROR_CODES = [
	'not_found',
	'too_large',
	'too_many_reports',
	'errors_unreachable',
] as const;

export type ErrorReportErrorCode = (typeof ERROR_REPORT_ERROR_CODES)[number];

/**
 * Where a report is posted, from the page's own origin, which keeps it on that origin inside the
 * Activity too, with the project's public key as its authentication. `project` is a number and
 * `key` the key, both public build configuration. No session is sent: a report can come before a
 * sign-in.
 */
export function errorReportUrl(project: string, key: string): string {
	const auth = new URLSearchParams({ sentry_version: SENTRY_VERSION, sentry_key: key });
	return `/api/errors/api/${encodeURIComponent(project)}/envelope/?${auth}`;
}

/** The same authentication as a header, which the relay passes through. */
export function errorReportAuth(key: string): string {
	return `Sentry sentry_version=${SENTRY_VERSION}, sentry_key=${key}`;
}

/** A frame of the stack. A report lists them oldest first, the one that threw last. */
export interface ErrorReportFrame {
	/** The script's address, without a query or a fragment. */
	readonly filename?: string;
	readonly function?: string;
	readonly lineno?: number;
	readonly colno?: number;
	/** Whether the frame is in the app's own code, on the page's origin. */
	readonly in_app?: boolean;
}

export interface ErrorReportException {
	/** The error's type, such as TypeError. */
	readonly type: string;
	/** The error's message. */
	readonly value: string;
	/** How it was caught: thrown and uncaught, or a rejection nothing handled. */
	readonly mechanism: {
		readonly type: 'onerror' | 'onunhandledrejection';
		readonly handled: false;
	};
	readonly stacktrace?: { readonly frames: readonly ErrorReportFrame[] };
}

/**
 * The one event a report holds: the error, and the few facts it may carry about where it
 * happened. No user, player, page address, cookies, breadcrumbs, time zone or trace.
 */
export interface ErrorReportEvent {
	/** 32 hexadecimal digits, new for each report. */
	readonly event_id: string;
	/** Seconds since the Unix epoch, on the device's clock. */
	readonly timestamp: number;
	readonly platform: 'javascript';
	readonly level: 'error';
	/** `<app>@<build>`. */
	readonly release: string;
	/** The environment, such as `dev` or `prod`. */
	readonly environment: string;
	/** The platform the app runs on, once it's known. */
	readonly tags: { readonly platform?: string };
	readonly contexts: {
		readonly device: {
			/** The screen's width and height, such as 390x844. */
			readonly screen_resolution: string;
			/** Whether the device has a connection. */
			readonly online: boolean;
		};
	};
	/** The user agent, from which the tracker tells the browser, the system and the device. */
	readonly request: { readonly headers: { readonly 'User-Agent': string } };
	readonly exception: { readonly values: readonly [ErrorReportException] };
}

/** The envelope that carries `event`, sent at `sentAt` (an ISO 8601 time). */
export function errorReportEnvelope(event: ErrorReportEvent, sentAt: string): string {
	const header = { event_id: event.event_id, sent_at: sentAt };
	return [header, { type: 'event' }, event].map((part) => JSON.stringify(part)).join('\n');
}
