// Finds what an import points at: a workspace package, an npm module or a path outside both.
import { posix } from 'node:path';

/** A workspace package. Its folder is relative to the repo root, with forward slashes. */
export interface Package {
	readonly name: string;
	readonly dir: string;
}

export type Target =
	| { readonly kind: 'package'; readonly name: string; readonly dir: string }
	| { readonly kind: 'module'; readonly name: string }
	| { readonly kind: 'outside' };

/** What a specifier imported from a file, relative to the repo root, points at. */
export function resolveImport(
	file: string,
	specifier: string,
	packages: readonly Package[],
): Target {
	if (specifier.startsWith('.')) {
		return resolvePath(posix.join(posix.dirname(file), specifier), packages);
	}
	// A path from a root, such as Vite's project root, depends on the bundler's settings.
	if (specifier.startsWith('/')) return { kind: 'outside' };
	const name = moduleName(specifier);
	const pkg = packages.find((candidate) => candidate.name === name);
	return pkg ? { kind: 'package', ...pkg } : { kind: 'module', name };
}

/** The package a path from the repo root lands in, if any. */
export function packageAt(path: string, packages: readonly Package[]): Package | undefined {
	return packages.find((pkg) => path === pkg.dir || path.startsWith(`${pkg.dir}/`));
}

function resolvePath(path: string, packages: readonly Package[]): Target {
	// A path into node_modules reaches the module installed there, like its name would.
	const segments = path.split('/');
	const installed = segments.lastIndexOf('node_modules');
	if (installed !== -1) {
		return { kind: 'module', name: moduleName(segments.slice(installed + 1).join('/')) };
	}
	const pkg = packageAt(path, packages);
	return pkg ? { kind: 'package', ...pkg } : { kind: 'outside' };
}

/** The npm package a bare specifier names, with its scope and without its subpath. */
function moduleName(specifier: string): string {
	const [first = '', second] = specifier.split('/');
	return first.startsWith('@') && second !== undefined ? `${first}/${second}` : first;
}
