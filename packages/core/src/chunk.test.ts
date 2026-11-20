import { describe, expect, it, vi } from 'vitest';
import { fetchChunk } from './chunk';

const MODULE = { default: 'the dialog' };

describe('fetchChunk', () => {
	it('gives the chunk’s module, and asks the version watch nothing', async () => {
		const checkNow = vi.fn(() => Promise.resolve(false));
		await expect(fetchChunk(() => Promise.resolve(MODULE), { checkNow })).resolves.toEqual({
			kind: 'came',
			module: MODULE,
		});
		expect(checkNow).not.toHaveBeenCalled();
	});

	it('says the page is out of date where the chunk didn’t come and a newer build is out', async () => {
		// The deploy that replaced this build no longer serves the chunk by the name this page asks for.
		const checkNow = vi.fn(() => Promise.resolve(true));
		const gone = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'));
		await expect(fetchChunk(gone, { checkNow })).resolves.toEqual({ kind: 'outdated' });
		expect(checkNow).toHaveBeenCalledOnce();
	});

	it('says it couldn’t connect where the chunk didn’t come and no newer build is out', async () => {
		const checkNow = vi.fn(() => Promise.resolve(false));
		const offline = () =>
			Promise.reject(new TypeError('Failed to fetch dynamically imported module'));
		await expect(fetchChunk(offline, { checkNow })).resolves.toEqual({ kind: 'offline' });
	});

	it('says nothing until the version watch answers', async () => {
		let answer: (newer: boolean) => void = () => {};
		const checkNow = () => new Promise<boolean>((resolve) => (answer = resolve));
		let said: unknown;
		void fetchChunk(() => Promise.reject(new Error('gone')), { checkNow }).then((fetched) => {
			said = fetched;
		});
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(said).toBeUndefined();
		answer(true);
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(said).toEqual({ kind: 'outdated' });
	});
});
