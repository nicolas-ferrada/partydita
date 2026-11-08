// A caught error as the event a report carries, with only what a report may: the error's type,
// message and stack, the release, the environment, the platform, the screen's size, whether
// there's a connection, and the user agent.
import type { ErrorReportEvent, ErrorReportException, ErrorReportFrame } from '@partydita/protocol';
import type { Caught } from './catcher';
import { scrubAddress, scrubText, type Page } from './scrub';
import type { ReportSettings } from './settings';
import { parseStack } from './stack';

/** The longest message kept: a longer one is cut, so that a report stays small. */
export const MAX_MESSAGE = 1000;
/** The longest type kept. */
const MAX_TYPE = 100;

/** What the device tells when an error is reported. */
export interface Device {
	/** The screen's width and height, such as 390x844. */
	readonly screen: string;
	readonly online: boolean;
	readonly userAgent: string;
}

/** A real exception, whose name and message the browser or the app's code wrote. */
interface Exception {
	readonly name: string;
	readonly message: string;
	readonly stack?: unknown;
}

// An Error, or a DOMException, which isn't an Error in every browser. An object that only looks
// like one, with a name and a message, could be the player's data, so it isn't one.
const isException = (value: unknown): value is Exception =>
	value instanceof Error || (typeof DOMException !== 'undefined' && value instanceof DOMException);

const cut = (text: string, length: number): string =>
	text.length > length ? `${text.slice(0, length - 1)}…` : text;

/** Whether a frame's address is on the page's origin: the app's code, not an extension's. */
const inApp = (file: string, page: Page): boolean => file.startsWith(`${page.origin}/`);

/** The exception `caught` is, on `page`. */
export function toException(caught: Caught, page: Page): ErrorReportException {
	const mechanism = {
		type: caught.kind === 'error' ? 'onerror' : 'onunhandledrejection',
		handled: false,
	} as const;
	const thrown = caught.kind === 'error' ? caught.error : caught.reason;
	const frames: ErrorReportFrame[] = (
		isException(thrown) && typeof thrown.stack === 'string' ? parseStack(thrown.stack) : []
	).map(({ function: name, file, line, column }) => {
		const filename = scrubAddress(file, page);
		return {
			filename,
			...(name === undefined ? {} : { function: name }),
			lineno: line,
			colno: column,
			in_app: inApp(filename, page),
		};
	});
	// With no stack, the place the browser says it was thrown.
	if (frames.length === 0 && caught.kind === 'error' && caught.file !== '') {
		const filename = scrubAddress(caught.file, page);
		frames.push({
			filename,
			lineno: caught.line,
			colno: caught.column,
			in_app: inApp(filename, page),
		});
	}
	const stacktrace = frames.length > 0 ? { stacktrace: { frames } } : {};
	if (isException(thrown)) {
		return {
			type: cut(thrown.name || 'Error', MAX_TYPE),
			value: cut(scrubText(thrown.message, page), MAX_MESSAGE),
			mechanism,
			...stacktrace,
		};
	}
	// A browser that gives no error at all, as for a script on another origin, still says what
	// happened.
	if (caught.kind === 'error' && thrown == null) {
		return {
			type: 'Error',
			value: cut(scrubText(caught.message, page), MAX_MESSAGE),
			mechanism,
			...stacktrace,
		};
	}
	// What was thrown or rejected that isn't an Error could hold anything, the player's data
	// included, so only its kind is told.
	const kind = thrown === null ? 'null' : typeof thrown;
	return {
		type: caught.kind === 'error' ? 'Error' : 'UnhandledRejection',
		value:
			caught.kind === 'error'
				? `A non-Error was thrown (${kind})`
				: `A promise was rejected with a non-Error (${kind})`,
		mechanism,
		...stacktrace,
	};
}

export interface EventFacts {
	readonly settings: ReportSettings;
	/** The platform's name, once the app knows it. */
	readonly platform: string | undefined;
	readonly device: Device;
	/** 32 hexadecimal digits. */
	readonly eventId: string;
	/** Milliseconds since the Unix epoch. */
	readonly now: number;
}

/** The event that reports `exception`. */
export function toEvent(
	exception: ErrorReportException,
	{ settings, platform, device, eventId, now }: EventFacts,
): ErrorReportEvent {
	return {
		event_id: eventId,
		timestamp: now / 1000,
		platform: 'javascript',
		level: 'error',
		release: settings.release,
		environment: settings.environment,
		tags: platform === undefined ? {} : { platform },
		contexts: { device: { screen_resolution: device.screen, online: device.online } },
		request: { headers: { 'User-Agent': device.userAgent } },
		exception: { values: [exception] },
	};
}
