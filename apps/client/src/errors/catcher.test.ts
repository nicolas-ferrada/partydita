import { describe, expect, it, vi } from 'vitest';
import { catchErrors, REPORTS_PER_PAGE, type Caught } from './catcher';

/** An uncaught error, as a window dispatches it. */
function errorEvent(error: unknown, message = 'Uncaught Error'): Event {
	return Object.assign(new Event('error'), {
		error,
		message,
		filename: 'https://partydita.com/assets/index.js',
		lineno: 1,
		colno: 2,
	});
}

/** An unhandled rejection, as a window dispatches it. */
function rejectionEvent(reason: unknown): Event {
	return Object.assign(new Event('unhandledrejection'), { reason });
}

describe('catchErrors', () => {
	it('keeps the errors caught before the hand-over, and gives them over in order', () => {
		const window = new EventTarget();
		const catcher = catchErrors(window);
		const thrown = new TypeError('first');
		window.dispatchEvent(errorEvent(thrown, 'Uncaught TypeError: first'));
		window.dispatchEvent(rejectionEvent('second'));
		const report = vi.fn<(caught: Caught) => void>();
		catcher.handOver(report);
		expect(report.mock.calls).toEqual([
			[
				{
					kind: 'error',
					error: thrown,
					message: 'Uncaught TypeError: first',
					file: 'https://partydita.com/assets/index.js',
					line: 1,
					column: 2,
				},
			],
			[{ kind: 'rejection', reason: 'second' }],
		]);
	});

	it('gives each error after the hand-over as it is caught', () => {
		const window = new EventTarget();
		const catcher = catchErrors(window);
		const report = vi.fn<(caught: Caught) => void>();
		catcher.handOver(report);
		expect(report).not.toHaveBeenCalled();
		window.dispatchEvent(rejectionEvent('later'));
		expect(report).toHaveBeenCalledExactlyOnceWith({ kind: 'rejection', reason: 'later' });
	});

	it('keeps only the first few before the hand-over', () => {
		const window = new EventTarget();
		const catcher = catchErrors(window);
		for (let i = 0; i < REPORTS_PER_PAGE + 5; i += 1) window.dispatchEvent(rejectionEvent(i));
		const report = vi.fn<(caught: Caught) => void>();
		catcher.handOver(report);
		expect(report).toHaveBeenCalledTimes(REPORTS_PER_PAGE);
		expect(report).toHaveBeenLastCalledWith({ kind: 'rejection', reason: REPORTS_PER_PAGE - 1 });
	});

	describe("the browser's notice that a ResizeObserver loop left notifications for the next frame", () => {
		// As browsers word it today, then as older ones did.
		const NOTICES = [
			'ResizeObserver loop completed with undelivered notifications.',
			'ResizeObserver loop limit exceeded',
		];

		it('is never caught, before the hand-over or after it, and takes none of the kept places', () => {
			const window = new EventTarget();
			const catcher = catchErrors(window);
			for (let i = 0; i < REPORTS_PER_PAGE; i += 1)
				for (const notice of NOTICES) window.dispatchEvent(errorEvent(null, notice));
			const before = new TypeError('before');
			window.dispatchEvent(errorEvent(before, 'Uncaught TypeError: before'));
			const report = vi.fn<(caught: Caught) => void>();
			catcher.handOver(report);
			for (const notice of NOTICES) window.dispatchEvent(errorEvent(null, notice));
			window.dispatchEvent(rejectionEvent('after'));
			expect(report.mock.calls).toEqual([
				[expect.objectContaining({ kind: 'error', error: before })],
				[{ kind: 'rejection', reason: 'after' }],
			]);
		});

		it('is told by the browser giving no error: an error the page threw is caught, whatever it says', () => {
			const window = new EventTarget();
			const catcher = catchErrors(window);
			const report = vi.fn<(caught: Caught) => void>();
			catcher.handOver(report);
			const thrown = NOTICES.map((notice) => new Error(notice));
			for (const error of thrown) window.dispatchEvent(errorEvent(error, `Uncaught ${error}`));
			window.dispatchEvent(errorEvent(null, 'Script error.'));
			expect(report.mock.calls.map(([caught]) => caught.kind === 'error' && caught.error)).toEqual([
				...thrown,
				null,
			]);
		});
	});
});
