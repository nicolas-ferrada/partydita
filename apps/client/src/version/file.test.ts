import { describe, expect, it, vi } from 'vitest';
import {
	buildIn,
	fetchVersionFile,
	isNewer,
	versionFile,
	VERSION_FILE,
	type FetchFile,
} from './file';

const OWN = 1_762_500_000_000;

describe('versionFile', () => {
	it('writes a build number that reading the file gives back', () => {
		expect(buildIn(JSON.parse(versionFile(OWN)))).toBe(OWN);
	});
});

describe('isNewer', () => {
	it('is true for a higher build number', () => {
		expect(isNewer(OWN, { build: OWN + 1 })).toBe(true);
		expect(isNewer(OWN, JSON.parse(versionFile(OWN + 60_000)))).toBe(true);
	});

	it('is false for the same build number, or a lower one, as while a deploy spreads', () => {
		expect(isNewer(OWN, { build: OWN })).toBe(false);
		expect(isNewer(OWN, { build: OWN - 1 })).toBe(false);
	});

	it('is false for a missing file', () => {
		expect(isNewer(OWN, undefined)).toBe(false);
		expect(isNewer(OWN, null)).toBe(false);
	});

	it('is false for a file off its shape', () => {
		const offShape: unknown[] = [
			{},
			[],
			'2000000000000',
			OWN + 1,
			{ build: String(OWN + 1) },
			{ build: null },
			{ build: Number.NaN },
			{ build: Number.POSITIVE_INFINITY },
			{ build: OWN + 0.5 },
			{ build: Number.MAX_SAFE_INTEGER + 2 },
			{ version: OWN + 1 },
		];
		for (const json of offShape) expect(isNewer(OWN, json), JSON.stringify(json)).toBe(false);
	});

	it('takes a file with fields it doesn’t know by its build number', () => {
		expect(isNewer(OWN, { build: OWN + 1, commit: 'abc1234' })).toBe(true);
	});
});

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
