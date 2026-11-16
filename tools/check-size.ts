// The size check: fails if the client's entry or its plaza is over its budget, if a game loads
// with the entry rather than as a chunk of its own, or a dressing of the plaza's table or its piñata
// with the plaza, listing every built file's size.
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ENTRY_BUDGET, PLAZA_BUDGET } from './size/budget.ts';
import { readBuild } from './size/build.ts';
import { dressingModule, DRESSINGS, gameModule, PAGE, PINATA, PLAZA } from './size/client.ts';
import { piecesInPlaza, entryFiles, gamesInEntry, lazyFiles } from './size/entry.ts';
import { measure } from './size/measure.ts';
import { formatTable, formatVerdict, judge, overBudget } from './size/report.ts';

const root = resolve(import.meta.dirname, '..');
// Every game in the workspace, by its folder.
const games = existsSync(join(root, 'games'))
	? readdirSync(join(root, 'games'), { withFileTypes: true })
			.filter(
				(entry) =>
					entry.isDirectory() && existsSync(join(root, 'games', entry.name, 'package.json')),
			)
			.map((entry) => gameModule(entry.name))
	: [];
// Every dressing of the plaza's table, by its file: all but their list and its tests.
const dressings = existsSync(join(root, DRESSINGS))
	? readdirSync(join(root, DRESSINGS))
			.filter((file) => file.endsWith('.ts') && file !== 'index.ts' && !file.endsWith('.test.ts'))
			.map(dressingModule)
	: [];

console.log('Building the client...');
const { manifest, files } = readBuild(root);
const entry = entryFiles(manifest, PAGE);
const report = judge(
	files.map(({ path, bytes }) => measure(path, bytes)),
	[
		{
			subject: 'The entry',
			heading: 'Entry, loaded before the app is interactive, and its fonts',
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
const misplaced = gamesInEntry(manifest, PAGE, games);
const dressed = piecesInPlaza(manifest, PAGE, PLAZA, dressings);
const hung = piecesInPlaza(manifest, PAGE, PLAZA, [PINATA]);
const verdict = [
	...formatVerdict(report),
	...misplaced,
	`Games, each a chunk of its own outside the entry: ${games.length - misplaced.length} of ${games.length}.`,
	...dressed,
	`The table's dressings, each a chunk of its own outside the plaza: ${dressings.length - dressed.length} of ${dressings.length}.`,
	...hung,
	`The piñata, a chunk of its own outside the plaza: ${hung.length === 0 ? 'yes' : 'no'}.`,
].join('\n');
if (overBudget(report) || misplaced.length > 0 || dressed.length > 0 || hung.length > 0) {
	console.error(`\nThe size check failed.\n${verdict}`);
	process.exitCode = 1;
} else {
	console.log(`\n${verdict}`);
}
