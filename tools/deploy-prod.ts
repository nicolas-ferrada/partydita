// Production's deploy: refuses unless the checkout is on main, with nothing uncommitted and equal to
// origin/main; then builds the client in production mode and publishes it to production's Worker,
// wrangler.jsonc's prod environment, uploading its source maps to the error tracker on the way
// (./deploy/publish.ts). With --dry-run, it builds, lists the files it would upload, and uploads
// and deploys nothing.
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { runGit } from './commit/commit.ts';
import {
	RELEASE_BRANCH,
	RELEASE_REMOTE,
	localOverrides,
	readCheckout,
	refusals,
} from './deploy/checkout.ts';
import { publish } from './deploy/publish.ts';

const root = resolve(import.meta.dirname, '..');
// wrangler.jsonc's environment for production.
const ENVIRONMENT = 'prod';

function main(): boolean {
	// Strict: a misspelled --dry-run stops here, rather than deploying.
	const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean', default: false } } });
	const dryRun = values['dry-run'];

	console.log(`Fetching ${RELEASE_REMOTE}/${RELEASE_BRANCH} to compare the checkout with it...`);
	try {
		runGit(['fetch', '--quiet', RELEASE_REMOTE, RELEASE_BRANCH]);
	} catch {
		console.error(`\nThe deploy refused: ${RELEASE_REMOTE}/${RELEASE_BRANCH} couldn't be fetched.`);
		return false;
	}
	const reasons = refusals({
		...readCheckout(runGit),
		overrides: localOverrides(process.env, (path) => existsSync(join(root, path))),
	});
	if (reasons.length > 0) {
		console.error(
			`\nThe deploy refused. Production deploys only from ${RELEASE_BRANCH}, with nothing uncommitted, equal to ${RELEASE_REMOTE}/${RELEASE_BRANCH}, and with the production build's own settings.`,
		);
		for (const reason of reasons) console.error(`- ${reason}`);
		return false;
	}

	publish({ mode: 'production', environment: ENVIRONMENT, dryRun });
	return true;
}

try {
	if (!main()) process.exitCode = 1;
} catch (error) {
	console.error(error);
	process.exitCode = 1;
}
