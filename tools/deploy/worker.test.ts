import { describe, expect, it } from 'vitest';
import { DISCORD_CSP_HEADER } from '../csp/policy.ts';
import { LONG_CACHE, PAGE_CACHE } from './headers.ts';
import worker, { type Env } from './worker.ts';

/** An assets binding that answers every request with `response`, and keeps the requests it got. */
function assets(response: () => Response): Env & { readonly asked: Request[] } {
	const asked: Request[] = [];
	return {
		asked,
		ASSETS: {
			fetch: (request) => {
				asked.push(request);
				return Promise.resolve(response());
			},
		},
	};
}

const html = (): Response =>
	new Response('<!doctype html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

describe('the Worker', () => {
	it('serves the built file the assets binding finds for the request', async () => {
		const env = assets(html);
		const request = new Request('https://next.example/?frame_id=a&instance_id=b');
		const served = await worker.fetch(request, env);
		expect(env.asked).toEqual([request]);
		expect(await served.text()).toBe('<!doctype html>');
	});

	it('sends the page under the headers, never stored, whatever the query', async () => {
		const served = await worker.fetch(
			new Request('https://next.example/?frame_id=a&instance_id=b&platform=mobile'),
			assets(html),
		);
		expect(served.headers.get('Content-Security-Policy')).toBe(DISCORD_CSP_HEADER);
		expect(served.headers.get('Cache-Control')).toBe(PAGE_CACHE);
	});

	it('judges a hashed file by its path, without the query', async () => {
		const served = await worker.fetch(
			new Request('https://next.example/assets/index-a1.js?v=1'),
			assets(() => new Response('export {};')),
		);
		expect(served.headers.get('Cache-Control')).toBe(LONG_CACHE);
	});
});
