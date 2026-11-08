// The layer check: fails on any import that breaks a layer rule, naming the file, the import and the rule.
// It checks the repo, or the workspace whose root folder it's given, as its tests' fixtures are.
import { resolve } from 'node:path';
import { checkWorkspace } from './layers/check.ts';
import { readWorkspace } from './layers/workspace.ts';

const [root = resolve(import.meta.dirname, '..')] = process.argv.slice(2);
const { packages, files } = readWorkspace(resolve(root));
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
