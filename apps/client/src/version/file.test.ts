import { VERSION_FILE } from '@partydita/core';
import { describe, expect, it, vi } from 'vitest';
import { fetchVersionFile, type FetchFile } from './file';

const OWN = 1_762_500_000_000;

describe('fetchVersionFile', () => {
	const answering = (ok: boolean, json: () => Promise<unknown>) =>
		vi.fn<FetchFile>(() => Promise.resolve({ ok, json }));

	it('fetches the file relative to the page, never from a cache, and gives its JSON', async () => {
		const fetch = answering(true, () => Promise.resolve({ build: OWN }));
		expect(await fetchVersionFile(fetch)).toEqual({ build: OWN });
		expect(fetch).toHaveBeenCalledExactlyOnceWith(VERSION_FILE, { cache: 'no-store' });
		expect(VERSION_FILE).not.toMatch(/^\/|:/);
	});

	it('gives nothing when the file isn’t served', async () => {
		const json = vi.fn(() => Promise.resolve({ build: OWN }));
		expect(await fetchVersionFile(answering(false, json))).toBeUndefined();
		expect(json).not.toHaveBeenCalled();
	});

	it('rejects when the body isn’t JSON, or the fetch fails', async () => {
		const html = answering(true, () => Promise.reject(new SyntaxError('Unexpected token <')));
		await expect(fetchVersionFile(html)).rejects.toThrow(SyntaxError);
		await expect(fetchVersionFile(() => Promise.reject(new TypeError('offline')))).rejects.toThrow(
			'offline',
		);
	});
});
