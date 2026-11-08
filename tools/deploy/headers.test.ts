import { describe, expect, it } from 'vitest';
import { VERSION_FILE } from '../../apps/client/src/version/file.ts';
import { DISCORD_CSP_HEADER } from '../csp/policy.ts';
import {
	LONG_CACHE,
	PAGE_CACHE,
	SECURITY_HEADERS,
	VERSION_CACHE,
	cacheControl,
	withHeaders,
} from './headers.ts';

// What the assets binding answers by default: a file that the browser revalidates each time.
const REVALIDATE = 'public, max-age=0, must-revalidate';

const file = (contentType: string, status = 200): Response =>
	new Response(status === 404 ? null : 'bytes', {
		status,
		headers: { 'Content-Type': contentType, 'Cache-Control': REVALIDATE },
	});

const page = (): Response => file('text/html; charset=utf-8');
const script = (status = 200): Response => file('text/javascript; charset=utf-8', status);

describe('SECURITY_HEADERS', () => {
	it("holds the page to Discord's CSP, read from its one source", () => {
		expect(SECURITY_HEADERS['Content-Security-Policy']).toBe(DISCORD_CSP_HEADER);
	});

	it('stops type sniffing and sends no referrer', () => {
		expect(SECURITY_HEADERS['X-Content-Type-Options']).toBe('nosniff');
		expect(SECURITY_HEADERS['Referrer-Policy']).toBe('no-referrer');
	});
});

describe('cacheControl', () => {
	it('keeps a hashed file for a year, never revalidated', () => {
		expect(cacheControl('/assets/index-a1.js', script())).toBe(LONG_CACHE);
		expect(LONG_CACHE).toBe('public, max-age=31536000, immutable');
	});

	it('renews the long rule when a browser revalidates a hashed file it holds', () => {
		const unchanged = new Response(null, {
			status: 304,
			headers: { 'Cache-Control': REVALIDATE },
		});
		expect(cacheControl('/assets/index-a1.js', unchanged)).toBe(LONG_CACHE);
	});

	it("doesn't keep a hashed file that wasn't found", () => {
		expect(cacheControl('/assets/missing-b2.js', script(404))).toBe(REVALIDATE);
	});

	it('never stores the page, whatever path served it', () => {
		expect(cacheControl('/', page())).toBe(PAGE_CACHE);
		expect(cacheControl('/index.html', page())).toBe(PAGE_CACHE);
		expect(PAGE_CACHE).toBe('no-store');
	});

	it('never stores the version file, found or not, so a page always reads the deployed one', () => {
		const version = `/${VERSION_FILE}`;
		expect(cacheControl(version, file('application/json'))).toBe(VERSION_CACHE);
		expect(cacheControl(version, new Response(null, { status: 404 }))).toBe(VERSION_CACHE);
		expect(VERSION_CACHE).toBe('no-store');
		expect(withHeaders(file('application/json'), version).headers.get('Cache-Control')).toBe(
			'no-store',
		);
	});

	it('leaves any other file with the rule it came with', () => {
		expect(cacheControl('/favicon.svg', file('image/svg+xml'))).toBe(REVALIDATE);
		expect(cacheControl('/missing.js', new Response(null, { status: 404 }))).toBeNull();
	});
});

describe('withHeaders', () => {
	it('adds the security headers and the cache rule, keeping the status and the body', async () => {
		const served = withHeaders(page(), '/');
		expect(served.status).toBe(200);
		expect(await served.text()).toBe('bytes');
		expect(served.headers.get('Content-Type')).toBe('text/html; charset=utf-8');
		for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
			expect(served.headers.get(name), name).toBe(value);
		}
		expect(served.headers.get('Cache-Control')).toBe(PAGE_CACHE);
	});

	it('adds the security headers to a response for a missing file too', () => {
		const served = withHeaders(new Response(null, { status: 404 }), '/missing.js');
		expect(served.status).toBe(404);
		expect(served.headers.get('Content-Security-Policy')).toBe(DISCORD_CSP_HEADER);
		expect(served.headers.has('Cache-Control')).toBe(false);
	});

	it('leaves the response it was given as it was', () => {
		const original = script();
		withHeaders(original, '/assets/index-a1.js');
		expect(original.headers.get('Cache-Control')).toBe(REVALIDATE);
		expect(original.headers.has('Content-Security-Policy')).toBe(false);
	});
});
