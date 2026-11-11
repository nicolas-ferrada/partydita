import { describe, expect, it, vi } from 'vitest';
import { createReporter, type RelayRequest } from './reporter';
import { startErrorReports, type MakeReporter } from './start';

const SETTINGS = { key: 'abc123', project: '42', environment: 'dev', release: 'partydita@abc1234' };

/** An uncaught error, as a window dispatches it. */
function errorEvent(error: Error): Event {
	return Object.assign(new Event('error'), {
		error,
		message: `Uncaught ${error.name}: ${error.message}`,
		filename: 'https://partydita.com/assets/index.js',
		lineno: 1,
		colno: 2,
	});
}

/** A promise and the function that settles it. */
function deferred() {
	let resolve = (): void => {};
	const promise = new Promise<void>((done) => {
		resolve = done;
	});
	return { promise, resolve };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A window, a first paint that waits for `paint.resolve()`, and the requests a reporter sends. */
function page() {
	const window = new EventTarget();
	const paint = deferred();
	const sent: { url: string; request: RelayRequest }[] = [];
	const makeReporter: MakeReporter = (settings, platform) =>
		createReporter({
			settings,
			platform,
			page: { origin: 'https://partydita.com', pathname: '/' },
			device: () => ({ screen: '1280x720', online: true, userAgent: 'Mozilla/5.0' }),
			send: (url, request) => {
				sent.push({ url, request });
				return Promise.resolve(new Response(null, { status: 200 }));
			},
			now: () => 0,
			eventId: () => '0'.repeat(32),
		});
	const load = vi.fn(() => Promise.resolve(makeReporter));
	return { window, paint, sent, load };
}

const reported = (sent: { request: RelayRequest }[]) =>
	sent.map(
		({ request }) => JSON.parse(request.body.split('\n')[2] ?? '').exception.values[0].value,
	);

describe('startErrorReports', () => {
	it('loads the reporter after the first paint, and sends the errors caught before it', async () => {
		const { window, paint, sent, load } = page();
		const reports = startErrorReports({
			target: window,
			settings: SETTINGS,
			afterPaint: () => paint.promise,
			load,
		});
		window.dispatchEvent(errorEvent(new TypeError('before the first screen')));
		reports.setPlatform('discord');
		await flush();
		expect(load).not.toHaveBeenCalled();
		expect(sent).toEqual([]);

		paint.resolve();
		await flush();
		expect(load).toHaveBeenCalledOnce();
		expect(reported(sent)).toEqual(['before the first screen']);
		expect(sent[0]?.request.body).toContain('"tags":{"platform":"discord"}');

		window.dispatchEvent(errorEvent(new RangeError('after it')));
		expect(reported(sent)).toEqual(['before the first screen', 'after it']);
	});

	it("never sends the browser's ResizeObserver loop notice, and still sends the page's errors and rejections", async () => {
		const { window, paint, sent, load } = page();
		startErrorReports({
			target: window,
			settings: SETTINGS,
			afterPaint: () => paint.promise,
			load,
		});
		const notice = (message: string) =>
			Object.assign(new Event('error'), {
				error: null,
				message,
				filename: 'https://partydita.com/',
				lineno: 0,
				colno: 0,
			});
		const rejection = (reason: unknown) =>
			Object.assign(new Event('unhandledrejection'), { reason });
		const dispatchAll = (when: string) => {
			window.dispatchEvent(notice('ResizeObserver loop completed with undelivered notifications.'));
			window.dispatchEvent(errorEvent(new TypeError(`uncaught ${when}`)));
			window.dispatchEvent(notice('ResizeObserver loop limit exceeded'));
			window.dispatchEvent(rejection(new Error(`rejected ${when}`)));
		};

		dispatchAll('before the reporter');
		paint.resolve();
		await flush();
		dispatchAll('after it');
		expect(reported(sent)).toEqual([
			'uncaught before the reporter',
			'rejected before the reporter',
			'uncaught after it',
			'rejected after it',
		]);
	});

	it('without the settings, loads nothing and sends nothing', async () => {
		const { window, paint, sent, load } = page();
		const afterPaint = vi.fn(() => paint.promise);
		startErrorReports({ target: window, settings: undefined, afterPaint, load });
		window.dispatchEvent(errorEvent(new TypeError('unreported')));
		paint.resolve();
		await flush();
		window.dispatchEvent(errorEvent(new TypeError('unreported too')));
		await flush();
		expect(afterPaint).not.toHaveBeenCalled();
		expect(load).not.toHaveBeenCalled();
		expect(sent).toEqual([]);
	});

	// Vitest fails the run on a rejection that nothing handled.
	it("goes on quietly when the reporter can't load", async () => {
		const { window } = page();
		const load = vi.fn(() =>
			Promise.reject(new TypeError('Failed to fetch dynamically imported module')),
		);
		startErrorReports({
			target: window,
			settings: SETTINGS,
			afterPaint: () => Promise.resolve(),
			load,
		});
		await flush();
		expect(load).toHaveBeenCalledOnce();
	});
});
