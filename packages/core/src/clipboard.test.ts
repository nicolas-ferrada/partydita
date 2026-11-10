import { describe, expect, it, vi } from 'vitest';
import { browserClipboard, type TextWriter } from './clipboard';

const LINK = 'https://partydita.com/?layer-name=Partydita#obs=stream-screen-test-key&lang=en';

describe('browserClipboard', () => {
	it('copies through the browser’s clipboard, and says it did', async () => {
		const writeText = vi.fn(() => Promise.resolve());
		const clipboard = browserClipboard(() => ({ writeText }));
		if (!clipboard.available) throw new Error('the clipboard should be available');
		await expect(clipboard.copy(LINK)).resolves.toBe(true);
		expect(writeText).toHaveBeenCalledWith(LINK);
	});

	it('writes before anything is awaited, while the press still counts', () => {
		const writeText = vi.fn(() => new Promise<void>(() => {}));
		const clipboard = browserClipboard(() => ({ writeText }));
		if (!clipboard.available) throw new Error('the clipboard should be available');
		void clipboard.copy(LINK);
		expect(writeText).toHaveBeenCalledTimes(1);
	});

	it('keeps the clipboard as the receiver of its write', async () => {
		const browser = {
			written: [] as string[],
			writeText(this: { written: string[] }, text: string) {
				this.written.push(text);
				return Promise.resolve();
			},
		};
		const clipboard = browserClipboard(() => browser);
		if (!clipboard.available) throw new Error('the clipboard should be available');
		await expect(clipboard.copy(LINK)).resolves.toBe(true);
		expect(browser.written).toEqual([LINK]);
	});

	it('says it didn’t copy where the browser refuses, and never rejects', async () => {
		const refusing: TextWriter = {
			writeText: () =>
				Promise.reject(new DOMException('Write permission denied.', 'NotAllowedError')),
		};
		const throwing: TextWriter = {
			writeText: () => {
				throw new TypeError('Illegal invocation');
			},
		};
		for (const writer of [refusing, throwing]) {
			const clipboard = browserClipboard(() => writer);
			if (!clipboard.available) throw new Error('the clipboard should be available');
			await expect(clipboard.copy(LINK)).resolves.toBe(false);
		}
	});

	it('is unavailable where the browser has no clipboard, or it can’t be reached', () => {
		expect(browserClipboard(() => undefined)).toEqual({ available: false });
		expect(browserClipboard(() => null)).toEqual({ available: false });
		const blocked = (): TextWriter => {
			throw new ReferenceError('window is not defined');
		};
		expect(browserClipboard(blocked)).toEqual({ available: false });
	});
});
