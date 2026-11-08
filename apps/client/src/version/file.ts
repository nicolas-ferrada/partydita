// Fetches the deployed build's version file, for the page to compare with its own build.
import { VERSION_FILE } from '@partydita/core';

/** The part of the page's fetch that reading the file uses. */
export type FetchFile = (
	path: string,
	init: { readonly cache: 'no-store' },
) => Promise<{ readonly ok: boolean; json(): Promise<unknown> }>;

/**
 * Fetches the deployed build's version file, relative to the page, so from its own origin, and
 * never from a cache. Gives its JSON, or undefined when it isn't served. Rejects as the fetch does,
 * or on a body that isn't JSON.
 */
export async function fetchVersionFile(fetch: FetchFile): Promise<unknown> {
	const response = await fetch(VERSION_FILE, { cache: 'no-store' });
	return response.ok ? response.json() : undefined;
}
