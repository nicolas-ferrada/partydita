// Checks the imports of the workspace's source files against the layer rules.
import { kitValuesInClient } from './barrel.ts';
import { findImports } from './imports.ts';
import { packageAt, resolveImport, type Package } from './resolve.ts';
import { layerOf, RULES, type RuleId } from './rules.ts';

/** A source file, with its path from the repo root. */
export interface SourceFile {
	readonly path: string;
	readonly source: string;
}

export interface Violation {
	readonly file: string;
	readonly line: number;
	readonly specifier: string;
	readonly rule: RuleId;
}

const RULE_IDS = Object.keys(RULES) as RuleId[];

/** Every problem in the workspace, one line each, naming where it is and the rule it breaks. */
export function checkWorkspace(
	packages: readonly Package[],
	files: readonly SourceFile[],
): string[] {
	const unlayered = packages
		.filter(({ dir }) => layerOf(dir) === undefined)
		.map(({ dir }) => `${dir}: a workspace package on no layer, so the layer order can't judge it`);
	const broken = checkImports(packages, files).map(
		({ file, line, specifier, rule }) =>
			`${file}:${line}: '${specifier}' breaks a layer rule: ${RULES[rule].text}`,
	);
	return [...unlayered, ...broken, ...kitValuesInClient(files)];
}

/** Each rule that each import breaks. */
export function checkImports(
	packages: readonly Package[],
	files: readonly SourceFile[],
): Violation[] {
	return files.flatMap(({ path, source }) => {
		const from = packageAt(path, packages);
		if (!from) return [];
		return findImports(path, source).flatMap(({ specifier, line }) => {
			const to = resolveImport(path, specifier, packages);
			if (to.kind === 'package' && to.dir === from.dir) return [];
			return RULE_IDS.filter((rule) => RULES[rule].breaks(from.dir, to, path)).map((rule) => ({
				file: path,
				line,
				specifier,
				rule,
			}));
		});
	});
}
