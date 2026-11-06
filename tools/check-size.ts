// The size check: fails if the client's entry is over its budget, listing every built file's size.
import { resolve } from 'node:path';
import { ENTRY_BUDGET } from './size/budget.ts';
import { readBuild } from './size/build.ts';
import { entryFiles } from './size/entry.ts';
import { measure } from './size/measure.ts';
import { formatTable, formatVerdict, judge } from './size/report.ts';

// The client's page: the browser loads it, its entry module and that module's imports up front.
const PAGE = 'index.html';

console.log('Building the client...');
const { manifest, files } = readBuild(resolve(import.meta.dirname, '..'));
const report = judge(
	files.map(({ path, bytes }) => measure(path, bytes)),
	entryFiles(manifest, PAGE),
	ENTRY_BUDGET,
);

for (const line of formatTable(report)) console.log(line);
if (report.over > 0) {
	console.error(`\nThe size check failed. ${formatVerdict(report)}`);
	process.exitCode = 1;
} else {
	console.log(`\n${formatVerdict(report)}`);
}
debugger;
