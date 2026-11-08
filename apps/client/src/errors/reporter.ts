// The error reporter, loaded after the first screen: sends each caught error to the server's
// relay, once, and never retries one. It sends a few a page at most, each error once, and none
// while the relay says to wait.
import { errorReportAuth, errorReportEnvelope, errorReportUrl } from '@partydita/protocol';
import { REPORTS_PER_PAGE, type Report } from './catcher';
import { toEvent, toException, type Device } from './event';
import { pauseAfter, type Answer } from './pause';
import type { Page } from './scrub';
import type { ReportSettings } from './settings';
import type { MakeReporter } from './start';

/** A request to the relay, as `fetch` takes it. */
export interface RelayRequest {
	readonly method: 'POST';
	readonly headers: Readonly<Record<string, string>>;
	readonly body: string;
	readonly credentials: 'omit';
	readonly referrerPolicy: 'no-referrer';
}

export interface ReporterOptions {
	readonly settings: ReportSettings;
	/** The platform's name, once the app knows it. */
	readonly platform: () => string | undefined;
	readonly page: Page;
	readonly device: () => Device;
	readonly send: (url: string, request: RelayRequest) => Promise<Answer>;
	/** Milliseconds since the Unix epoch. */
	readonly now: () => number;
	/** A new id: 32 hexadecimal digits. */
	readonly eventId: () => string;
}

export function createReporter(options: ReporterOptions): Report {
	const { settings, page, send, now } = options;
	const url = errorReportUrl(settings.project, settings.key);
	const seen = new Set<string>();
	let sent = 0;
	let pausedUntil = 0;
	return (caught) => {
		// A reporter that threw would be caught as one more error, and report itself in a loop.
		try {
			if (sent >= REPORTS_PER_PAGE || now() < pausedUntil) return;
			const exception = toException(caught, page);
			const frames = exception.stacktrace?.frames ?? [];
			const top = frames[frames.length - 1];
			const fingerprint = JSON.stringify([exception.type, exception.value, top]);
			if (seen.has(fingerprint)) return;
			seen.add(fingerprint);
			sent += 1;
			const event = toEvent(exception, {
				settings,
				platform: options.platform(),
				device: options.device(),
				eventId: options.eventId(),
				now: now(),
			});
			// No cookies and no referrer: the page's address can hold a room code or a sign-in.
			send(url, {
				method: 'POST',
				headers: { 'X-Sentry-Auth': errorReportAuth(settings.key) },
				body: errorReportEnvelope(event, new Date(now()).toISOString()),
				credentials: 'omit',
				referrerPolicy: 'no-referrer',
			}).then(
				(answer) => {
					pausedUntil = Math.max(pausedUntil, now() + pauseAfter(answer, now()));
				},
				() => {
					// Not sent, as offline: the report is dropped.
				},
			);
		} catch {
			// The report is dropped.
		}
	};
}

/** 32 hexadecimal digits, at random. */
function randomId(): string {
	return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
		byte.toString(16).padStart(2, '0'),
	).join('');
}

/** The reporter in the browser, which sends through `fetch` from the page's own origin. */
export const browserReporter: MakeReporter = (settings, platform) =>
	createReporter({
		settings,
		platform,
		page: window.location,
		device: () => ({
			screen: `${window.screen.width}x${window.screen.height}`,
			online: navigator.onLine,
			userAgent: navigator.userAgent,
		}),
		send: (url, request) => fetch(url, request),
		now: Date.now,
		eventId: randomId,
	});
