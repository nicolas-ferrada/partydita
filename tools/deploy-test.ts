// The test build's deploy: refuses unless the checkout is on dev, with nothing uncommitted and equal
// to origin/dev (./deploy/checkout.ts); then builds the client in test mode and publishes it to the
// test build's Worker, at the top of wrangler.jsonc, uploading its source maps to the error tracker
// on the way (./deploy/publish.ts). With --dry-run, it checks and builds the same way, lists the
// files it would upload, and uploads and deploys nothing.
import { parseArgs } from 'node:util';
import { TEST_BUILD } from './deploy/checkout.ts';
import { mayDeploy } from './deploy/guard.ts';
import { publish } from './deploy/publish.ts';

// wrangler.jsonc's environment for the test build: none, its top.
const ENVIRONMENT = '';

function main(): boolean {
	// Strict: a misspelled --dry-run stops here, rather than deploying.
	const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean', default: false } } });
	if (!mayDeploy(TEST_BUILD)) return false;
	publish({ mode: TEST_BUILD.mode, environment: ENVIRONMENT, dryRun: values['dry-run'] });
	return true;
}

try {
	if (!main()) process.exitCode = 1;
} catch (error) {
	console.error(error);
	process.exitCode = 1;
}
