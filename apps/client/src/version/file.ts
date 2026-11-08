// The version file: what the build writes at its root to say which build it is, and how an open
// page reads the deployed one's to tell whether a newer build is out. The build, the page and the
// test build's Worker all read it from here. Nothing in it needs Node or the DOM.

/** The file's name, at the build's root, next to the page. */
export const VERSION_FILE = 'version.json';

/** The file's contents for a build number. */
export function versionFile(build: number): string {
	return JSON.stringify({ build });
}

/** The build number a version file's JSON holds, or undefined when it's off-shape. */
export function buildIn(json: unknown): number | undefined {
	if (typeof json !== 'object' || json === null) return undefined;
	const { build } = json as { readonly build?: unknown };
	return typeof build === 'number' && Number.isSafeInteger(build) && build > 0 ? build : undefined;
}

/**
 * Whether the deployed build's version file names a newer build than `own`. Only a higher number
 * does: while a deploy spreads, an older file can still be served for a few seconds.
 */
export function isNewer(own: number, json: unknown): boolean {
	const deployed = buildIn(json);
	return deployed !== undefined && deployed > own;
}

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
