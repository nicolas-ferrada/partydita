// The version file: what the build writes at its root to say which build it is, and how a page
// tells from the deployed build's whether a newer one is out. The build, the client and the test
// build's Worker read it from here.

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
