// Reads a fresh production build of the client: Vite's manifest and the bytes of every built file.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import type { Manifest } from './entry.ts';

export interface BuiltFile {
	/** The file, from the build's output folder, with forward slashes as the manifest writes them. */
	readonly path: string;
	readonly bytes: Uint8Array;
}

export interface Build {
	readonly manifest: Manifest;
	readonly files: readonly BuiltFile[];
}

// Vite's own folder in the output, where the manifest goes: build metadata, never served.
const VITE_DIR = '.vite/';

/**
 * Runs the client's build script, the one `npm run build` runs, adding Vite's manifest: as for
 * production, or in `mode`, such as test for the test build, with `settings` over the mode's own, as
 * the environment's are. It builds into a temporary folder, so it never measures a stale build and
 * leaves `apps/client/dist` alone.
 */
export function readBuild(
	root: string,
	mode?: string,
	settings: Readonly<Record<string, string>> = {},
): Build {
	const outDir = mkdtempSync(join(tmpdir(), 'partydita-size-'));
	const inMode = mode === undefined ? '' : ` --mode ${mode}`;
	try {
		// A single command string through the shell: on Windows, npm is a .cmd that Node won't run
		// without one.
		const { status, error } = spawnSync(
			`npm run build --silent -w @partydita/client -- --manifest --outDir "${outDir}" --emptyOutDir --logLevel warn${inMode}`,
			{ cwd: root, shell: true, stdio: 'inherit', env: { ...process.env, ...settings } },
		);
		if (error) throw error;
		if (status !== 0) throw new Error(`The client build failed with exit code ${status}`);
		const manifest = JSON.parse(
			readFileSync(join(outDir, VITE_DIR, 'manifest.json'), 'utf8'),
		) as Manifest;
		const files = readdirSync(outDir, { recursive: true, withFileTypes: true })
			.filter((entry) => entry.isFile())
			.map((entry) => relative(outDir, join(entry.parentPath, entry.name)).split(sep).join('/'))
			.filter((path) => !path.startsWith(VITE_DIR))
			.sort()
			.map((path) => ({ path, bytes: readFileSync(join(outDir, path)) }));
		return { manifest, files };
	} finally {
		rmSync(outDir, { recursive: true, force: true });
	}
}
