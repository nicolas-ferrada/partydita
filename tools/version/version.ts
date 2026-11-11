// The app's version, written in the repo's package.json alone, which npm copies into the lockfile:
// the build reads it from there, and a release bumps it there, with its section in CHANGELOG.md.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The repo's root, from this file's folder, whatever folder the script runs in.
const ROOT = resolve(import.meta.dirname, '../..');

// A release's version, as semver writes it: major, minor and patch, with no leading zero, and no
// prerelease or build part, which the app's releases don't use.
const RELEASE = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;

/** The version a package.json's JSON holds. Throws when it has none, or one that isn't a release's. */
export function versionIn(json: unknown): string {
	const version =
		typeof json === 'object' && json !== null
			? (json as { readonly version?: unknown }).version
			: undefined;
	if (typeof version !== 'string' || !RELEASE.test(version)) {
		throw new Error(`package.json's version isn't a release's, such as 0.58.0: ${String(version)}`);
	}
	return version;
}

/** The app's version, from the repo's package.json. */
export function readVersion(): string {
	return versionIn(JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8')));
}
