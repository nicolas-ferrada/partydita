// The commit a build is made from, which the settings show, so that a tester names what they ran,
// and which its error reports name as their release.
import { execFileSync } from 'node:child_process';

/** What a build names when git can't say which commit it is: no git, or no repo. */
export const NO_COMMIT = 'dev';

/** Runs git with arguments and gives what it printed. */
export type Git = (args: readonly string[]) => string;

// A short hash is hexadecimal and at least 4 digits long, whatever length git picks for the repo.
const SHORT_HASH = /^[0-9a-f]{4,40}$/;

/**
 * Runs git in the checkout this file is in, without printing its errors: a failure throws. Not in
 * the current folder, which can be another checkout's, as when a worktree's build or deploy is
 * started from the main checkout: git would read that one's commit instead.
 */
export const runGit: Git = (args) =>
	execFileSync('git', args, {
		cwd: import.meta.dirname,
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'ignore'],
	});

/** The short hash of the checked-out commit, or `dev` when git can't give one. */
export function buildCommit(git: Git = runGit): string {
	try {
		const hash = git(['rev-parse', '--short', 'HEAD']).trim();
		return SHORT_HASH.test(hash) ? hash : NO_COMMIT;
	} catch {
		return NO_COMMIT;
	}
}
