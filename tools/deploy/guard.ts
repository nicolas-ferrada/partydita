// Runs the checkout's guard (./checkout.ts) on this machine before a deploy, printing why the
// checkout may not deploy the build, when it may not.
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runGit } from '../commit/commit.ts';
import { type Build, REMOTE, checkoutRefusals, refusedHeading } from './checkout.ts';

const root = resolve(import.meta.dirname, '../..');

/** Whether this checkout may deploy the build. When it may not, it says why. */
export function mayDeploy(build: Build): boolean {
	console.log(`Fetching ${REMOTE}/${build.branch} to compare the checkout with it...`);
	const reasons = checkoutRefusals(build, {
		git: runGit,
		env: process.env,
		exists: (path) => existsSync(join(root, path)),
	});
	if (reasons.length === 0) return true;
	console.error(`\n${refusedHeading(build)}`);
	for (const reason of reasons) console.error(`- ${reason}`);
	return false;
}
