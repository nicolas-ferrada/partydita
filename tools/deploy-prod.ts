// Production's deploy: refuses unless the checkout is on main, with nothing uncommitted and equal to
// origin/main; then builds the client in production mode and publishes it to production's Worker,
// wrangler.jsonc's prod environment. With --dry-run, it builds, lists the files it would upload,
// and deploys nothing.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { runGit } from './commit/commit.ts';
import {
	RELEASE_BRANCH,
	RELEASE_REMOTE,
	localOverrides,
	readCheckout,
	refusals,
} from './deploy/checkout.ts';

const root = resolve(import.meta.dirname, '..');
// Where the build goes, and what wrangler.jsonc's assets publish.
const BUILT = 'apps/client/dist';
// wrangler.jsonc's environment for production.
const ENVIRONMENT = 'prod';

/** Runs a command at the repo's root, printing what it prints, and throws when it fails. */
function run(command: string): void {
	// A single command string through the shell: on Windows, npm is a .cmd that Node won't run
	// without one.
	const { status, error } = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit' });
	if (error) throw error;
	if (status !== 0) throw new Error(`${command} failed with exit code ${status}`);
}

/** Every built file, from the build's folder, with forward slashes. */
function builtFiles(): string[] {
	const folder = join(root, BUILT);
	return readdirSync(folder, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => relative(folder, join(entry.parentPath, entry.name)).split(sep).join('/'))
		.sort();
}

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

	console.log('Building the client in production mode...');
	run('npm run build -- --mode production');
	const files = builtFiles();
	console.log(`\n${dryRun ? 'It would upload' : 'Uploading'} ${files.length} files from ${BUILT}:`);
	for (const file of files) console.log(`  ${file}`);
	console.log('');
	run(`npx wrangler deploy --env ${ENVIRONMENT}${dryRun ? ' --dry-run' : ''}`);
	if (dryRun) console.log('\nA dry run: nothing was deployed.');
	return true;
}

try {
	if (!main()) process.exitCode = 1;
} catch (error) {
	console.error(error);
	process.exitCode = 1;
}
