// The headers that the client's Worker, the test build's and production's, puts on each response
// it serves.
import { VERSION_FILE } from '@partydita/core';
import { DISCORD_CSP_HEADER } from '../csp/policy.ts';

/**
 * On every response. Discord's CSP makes a browser opening the build at its own URL hold the page
 * to the rules Discord does.
 */
export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
	'Content-Security-Policy': DISCORD_CSP_HEADER,
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'no-referrer',
};

// Vite names every file in assets/ after a hash of its contents, so a name never changes meaning
// and a browser can keep it as long as it likes.
const HASHED = '/assets/';
export const LONG_CACHE = 'public, max-age=31536000, immutable';

// The page names the current hashed files, so a browser must fetch it anew every time.
export const PAGE_CACHE = 'no-store';

// The version file says which build is deployed now, and an open page fetches it to compare with
// its own, so neither a browser nor a proxy may keep it.
const VERSION = `/${VERSION_FILE}`;
export const VERSION_CACHE = 'no-store';

// A hashed file found, or found unchanged. A 304 renews the rule a browser stored with the file,
// so it gets the long one too.
const FOUND = [200, 304];

/**
 * The cache rule for a response: long for a hashed file found, none for the page or the version
 * file, and otherwise whatever the response already says.
 */
export function cacheControl(pathname: string, response: Response): string | null {
	if (pathname.startsWith(HASHED) && FOUND.includes(response.status)) return LONG_CACHE;
	if (pathname === VERSION) return VERSION_CACHE;
	if (response.headers.get('Content-Type')?.startsWith('text/html')) return PAGE_CACHE;
	return response.headers.get('Cache-Control');
}

/** The response as served for `pathname`, with the security headers and its cache rule. */
export function withHeaders(response: Response, pathname: string): Response {
	// A fetched response's headers can't be changed, so the copy gets them.
	const served = new Response(response.body, response);
	for (const [name, value] of Object.entries(SECURITY_HEADERS)) served.headers.set(name, value);
	const cache = cacheControl(pathname, response);
	if (cache !== null) served.headers.set('Cache-Control', cache);
	return served;
}
