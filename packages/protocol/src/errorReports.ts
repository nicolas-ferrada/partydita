// Error reports: the server relays them to the error tracker without the player's IP. The relay
// takes a Sentry envelope holding one event, which may carry only the fields below.

/** The version of the Sentry protocol the envelope is written in. */
const SENTRY_VERSION = '7';

/** What the relay answers, besides the generic errors, when it doesn't take a report. */
export type ErrorReportCode =
	/** Wrong project, or this environment doesn't take reports. */
	| 'not_found'
	/** The envelope is too big. */
	| 'too_large'
	/** Too many reports from this network for now: they're dropped, never retried. */
	| 'too_many_reports'
	/** The tracker didn't answer. */
	| 'errors_unreachable';

/**
 * Where a report is posted, on the page's own origin, with the project's public key as its
 * authentication: `project` is a number and `key` the key, both public build configuration.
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
