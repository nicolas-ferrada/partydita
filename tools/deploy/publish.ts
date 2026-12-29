// Publishes the client to one of its Workers (wrangler.jsonc): builds it with hidden source maps,
// uploads them to the error tracker when the environment has the upload's settings, deletes them so
// that they're never served, and deploys the rest. A dry run uploads and deploys nothing.
import { SentryCli } from '@sentry/cli';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
// By its path: it imports nothing, so Node runs it as it's written.
import { releaseOf } from '../../packages/core/src/release.ts';
import { buildCommit } from '../commit/commit.ts';
import {
	UPLOAD_SETTINGS,
	isSourceMap,
	missingSettings,
	namesSourceMap,
	redact,
	skippedNote,
	uploadArgs,
} from './sourceMaps.ts';

const root = resolve(import.meta.dirname, '../..');
// Where the build goes, and what wrangler.jsonc's assets publish.
const BUILT = 'apps/client/dist';
// The built files a browser reads as text, where a comment could point at a source map.
const TEXT = /\.(?:m?js|css|html)$/;

export interface Target {
	/** The build's mode, which picks its settings file in apps/client. */
	readonly mode: 'test' | 'production';
	/** wrangler.jsonc's environment: '' for the test build's, at its top. */
	readonly environment: string;
	readonly dryRun: boolean;
}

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

/**
 * Uploads the build's source maps for the release its reports carry, unless the environment lacks
 * the upload's settings, or it's a dry run. A failed upload stops the deploy: the maps can't be
 * made again for a build once it's deployed.
 */
function uploadSourceMaps(dryRun: boolean): void {
	const missing = missingSettings(process.env);
	if (missing.length > 0) {
		console.log(skippedNote(missing));
		return;
	}
	// The build named the same commit: the checkout hasn't moved since.
	const release = releaseOf(buildCommit());
	if (dryRun) {
		console.log(
			`A dry run: the source maps would be uploaded to the error tracker for ${release}.`,
		);
		return;
	}
	console.log(`Uploading the source maps to the error tracker for ${release}...`);
	// Its own path, with no shell: nothing in the arguments is ever read as a command.
	const { status, error, stdout, stderr } = spawnSync(
		SentryCli.getPath(),
		uploadArgs(release, BUILT),
		{
			cwd: root,
			// The settings come from the environment only, not from a .env file it would read too.
			env: { ...process.env, SENTRY_LOAD_DOTENV: '0' },
			encoding: 'utf8',
		},
	);
	if (stdout) console.log(redact(stdout, process.env));
	if (stderr) console.error(redact(stderr, process.env));
	if (error) throw error;
	if (status !== 0) {
		throw new Error(
			`The source maps' upload failed with exit code ${status}, so nothing was deployed. To deploy without uploading them, leave ${UPLOAD_SETTINGS[0]} unset.`,
		);
	}
}

/**
 * Clears the build of its source maps before it's deployed: refuses a build whose files point at
 * one, uploads them, and deletes them whatever happens, so that they're never served.
 */
export function clearSourceMaps(dryRun: boolean): void {
	try {
		const pointing = builtFiles().filter(
			(file) => TEXT.test(file) && namesSourceMap(readFileSync(join(root, BUILT, file), 'utf8')),
		);
		if (pointing.length > 0) {
			throw new Error(`These built files point at a source map: ${pointing.join(', ')}`);
		}
		uploadSourceMaps(dryRun);
	} finally {
		for (const file of builtFiles().filter(isSourceMap)) rmSync(join(root, BUILT, file));
	}
}

export function publish({ mode, environment, dryRun }: Target): void {
	console.log(`Building the client in ${mode} mode...`);
	// Hidden: the built files carry no comment pointing at their maps.
	run(`npm run build -- --mode ${mode} --sourcemap hidden`);
	// An event's page goes only where the server has events: the dev environment's, for now.
	if (mode === 'test') run(`npm run build:event -- --mode ${mode} --sourcemap hidden`);
	clearSourceMaps(dryRun);
	const files = builtFiles();
	console.log(`\n${dryRun ? 'It would upload' : 'Uploading'} ${files.length} files from ${BUILT}:`);
	for (const file of files) console.log(`  ${file}`);
	console.log('');
	run(`npx wrangler deploy --env=${environment || '""'}${dryRun ? ' --dry-run' : ''}`);
	if (dryRun) console.log('\nA dry run: nothing was deployed.');
}
