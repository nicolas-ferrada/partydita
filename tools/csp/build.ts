// Which build a page serves, from its entry's code: the app's version and the commit it was made
// from, which the client's entry carries as one object, its version then its commit
// (apps/client/src/index.ts), and whether it's the build the CSP check expects.
import { NO_COMMIT } from '../commit/commit.ts';

/** What a build says it is. */
export interface NamedBuild {
	readonly version: string;
	readonly commit: string;
}

/** The build a check expects: its version, its commit, either or neither. */
export interface ExpectedBuild {
	readonly version?: string | undefined;
	readonly commit?: string | undefined;
}

// A string's quotes, which a minifier picks as it likes.
const QUOTE = '["\'`]';

// `version: "0.58.0", commit: "a1b2c3d"`, with the version's quotes and then the commit's matched.
const BUILD = new RegExp(
	`\\bversion:\\s*(${QUOTE})(\\d+\\.\\d+\\.\\d+)\\1,\\s*commit:\\s*(${QUOTE})([0-9a-f]{4,40}|${NO_COMMIT})\\3`,
);

// A commit's hash, as short as git shortens one.
const HASH = /^[0-9a-f]{4,40}$/;

/** The build the entry's code names, or undefined when it names none. */
export function namedBuild(code: string): NamedBuild | undefined {
	const match = BUILD.exec(code);
	const [, , version, , commit] = match ?? [];
	return version !== undefined && commit !== undefined ? { version, commit } : undefined;
}

/**
 * Whether two hashes name the same commit: the same, or one the other cut short, as git shortens
 * it to a length of its own on each machine.
 */
export function sameCommit(a: string, b: string): boolean {
	const [one, other] = [a.toLowerCase(), b.toLowerCase()];
	if (one === other) return one !== '';
	return HASH.test(one) && HASH.test(other) && (one.startsWith(other) || other.startsWith(one));
}

/**
 * What's wrong with the build an entry names, against the version and the commit expected, where
 * either is: undefined when nothing is.
 */
export function buildProblem(
	found: NamedBuild | undefined,
	expected: ExpectedBuild,
): string | undefined {
	if (expected.version === undefined && expected.commit === undefined) return undefined;
	if (found === undefined) return 'Its entry names no version and commit.';
	if (expected.commit !== undefined && !sameCommit(found.commit, expected.commit)) {
		return `Its entry names commit ${found.commit}, not ${expected.commit}.`;
	}
	if (expected.version !== undefined && found.version !== expected.version) {
		return `Its entry names version ${found.version}, not ${expected.version}.`;
	}
	return undefined;
}

/** The address of the page's entry, its module script, as the page names it. */
export function entryScript(html: string): string | undefined {
	const tag = /<script\b[^>]*\btype="module"[^>]*>/i.exec(html)?.[0];
	return tag === undefined ? undefined : /\bsrc="([^"]+)"/i.exec(tag)?.[1];
}
