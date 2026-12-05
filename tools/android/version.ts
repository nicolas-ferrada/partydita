// The Android app's version, from the client's: Google Play shows the name, and takes a build only
// with a code above every code it already has.

/** Room for each of the minor and the patch in the code. */
const PART = 1000;

/**
 * The version code of a version as `package.json` writes it, which grows with it: 0.62.1 is 62001,
 * and 1.0.0 is 1000000.
 */
export function versionCode(version: string): number {
	const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
	if (!match) throw new Error(`${version} is not a version as major.minor.patch.`);
	const [major, minor, patch] = match.slice(1).map(Number) as [number, number, number];
	if (minor >= PART || patch >= PART)
		throw new Error(`${version} has a part of ${PART} or more, which its code has no room for.`);
	return (major * PART + minor) * PART + patch;
}
