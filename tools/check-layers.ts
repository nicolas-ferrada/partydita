// The layer check: fails on any import that breaks a layer rule, naming the file, the import and the rule.
import { resolve } from 'node:path';
import { checkWorkspace } from './layers/check.ts';
import { readWorkspace } from './layers/workspace.ts';

const { packages, files } = readWorkspace(resolve(import.meta.dirname, '..'));
const problems = checkWorkspace(packages, files);

if (problems.length > 0) {
	for (const problem of problems) console.error(problem);
	console.error(`\nThe layer check failed: ${problems.length} problem(s).`);
	process.exitCode = 1;
} else {
	console.log(
		`Layers: the imports of ${files.length} files in ${packages.length} packages follow the rules.`,
	);
}
