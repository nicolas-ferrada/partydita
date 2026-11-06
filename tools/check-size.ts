// The size check: fails if the client's entry or its plaza is over its budget, listing every built
// file's size.
import { resolve } from 'node:path';
import { ENTRY_BUDGET, PLAZA_BUDGET } from './size/budget.ts';
import { readBuild } from './size/build.ts';
import { entryFiles, lazyFiles } from './size/entry.ts';
import { measure } from './size/measure.ts';
import { formatTable, formatVerdict, judge, overBudget } from './size/report.ts';

// The client's page: the browser loads it, its entry module and that module's imports up front.
const PAGE = 'index.html';
// The plaza's module, as the manifest keys it: from the client's folder, where Vite's root is.
const PLAZA = '../../packages/plaza/src/index.ts';

console.log('Building the client...');
const { manifest, files } = readBuild(resolve(import.meta.dirname, '..'));
const entry = entryFiles(manifest, PAGE);
const report = judge(
	files.map(({ path, bytes }) => measure(path, bytes)),
	[
		{
			subject: 'The entry',
			heading: 'Entry, loaded before the app is interactive',
			paths: entry,
			budget: ENTRY_BUDGET,
		},
		{
			subject: 'The plaza',
			heading: 'Plaza, its code and assets, loaded after the first screen',
			paths: lazyFiles(manifest, PLAZA, entry),
			budget: PLAZA_BUDGET,
		},
	],
);

for (const line of formatTable(report)) console.log(line);
const verdict = formatVerdict(report).join('\n');
if (overBudget(report)) {
	console.error(`\nThe size check failed.\n${verdict}`);
	process.exitCode = 1;
} else {
	console.log(`\n${verdict}`);
}
