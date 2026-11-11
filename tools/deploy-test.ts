// The test build's deploy: builds the client in test mode and publishes it to the test build's
// Worker, at the top of wrangler.jsonc, uploading its source maps to the error tracker on the way
// (./deploy/publish.ts). With --dry-run, it builds, lists the files it would upload, and uploads
// and deploys nothing.
import { parseArgs } from 'node:util';
import { publish } from './deploy/publish.ts';

try {
	// Strict: a misspelled --dry-run stops here, rather than deploying.
	const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean', default: false } } });
	publish({ mode: 'test', environment: '', dryRun: values['dry-run'] });
} catch (error) {
	console.error(error);
	process.exitCode = 1;
}
