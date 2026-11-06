// Reads the workspace from disk: its packages, and the source files in each.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SourceFile } from './check.ts';
import type { Package } from './resolve.ts';

const SOURCE = /\.(?:[cm]?[jt]sx?|svelte)$/;

// Installed or generated, never written by hand.
const SKIPPED = new Set(['node_modules', 'dist', 'build', 'coverage']);

export interface Workspace {
	readonly packages: Package[];
	readonly files: SourceFile[];
}

export function readWorkspace(root: string): Workspace {
	const packages = packageDirs(root).map((dir) => ({ name: packageName(root, dir), dir }));
	const files = packages
		.flatMap(({ dir }) => sourcePaths(root, dir))
		.map((path) => ({ path, source: readFileSync(join(root, path), 'utf8') }));
	return { packages, files };
}

/** The folders of the workspaces that the root package.json lists. */
function packageDirs(root: string): string[] {
	const { workspaces = [] } = readJson(root, 'package.json') as { workspaces?: string[] };
	return workspaces
		.flatMap((pattern) => {
			if (!pattern.includes('*')) return [pattern];
			// Only a folder of packages (folder/*) is read: any other glob fails rather than miss packages.
			if (!/^[^*]+\/\*$/.test(pattern)) {
				throw new Error(`Unsupported workspace pattern: ${pattern}`);
			}
			const parent = pattern.slice(0, -2);
			if (!existsSync(join(root, parent))) return [];
			return readdirSync(join(root, parent), { withFileTypes: true })
				.filter((entry) => entry.isDirectory())
				.map((entry) => `${parent}/${entry.name}`);
		})
		.filter((dir) => existsSync(join(root, dir, 'package.json')))
		.sort();
}

function packageName(root: string, dir: string): string {
	const { name } = readJson(root, `${dir}/package.json`) as { name?: unknown };
	if (typeof name !== 'string') throw new Error(`${dir}/package.json has no name`);
	return name;
}

/** The source files in a folder and below, as paths from the root. */
function sourcePaths(root: string, dir: string): string[] {
	return readdirSync(join(root, dir), { withFileTypes: true })
		.sort((a, b) => (a.name < b.name ? -1 : 1))
		.flatMap((entry) => {
			const path = `${dir}/${entry.name}`;
			if (entry.isDirectory()) {
				const skipped = entry.name.startsWith('.') || SKIPPED.has(entry.name);
				return skipped ? [] : sourcePaths(root, path);
			}
			return entry.isFile() && SOURCE.test(entry.name) ? [path] : [];
		});
}

function readJson(root: string, path: string): unknown {
	return JSON.parse(readFileSync(join(root, path), 'utf8'));
}
