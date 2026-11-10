// The size check: fails if the client's entry or its plaza is over its budget, or if a game or the
// stream page loads with the entry rather than as a chunk of its own, listing every built file's
// size and what the stream page adds to the entry.
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ENTRY_BUDGET, PLAZA_BUDGET } from './size/budget.ts';
import { readBuild } from './size/build.ts';
import { gameModule, PAGE, PLAZA, STREAM_PAGE } from './size/client.ts';
import { chunksInEntry, entryFiles, lazyFiles } from './size/entry.ts';
import { measure } from './size/measure.ts';
import { formatTable, formatVerdict, judge, kb, overBudget } from './size/report.ts';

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

console.log('Building the client...');
const { manifest, files } = readBuild(root);
const entry = entryFiles(manifest, PAGE);
const measured = files.map(({ path, bytes }) => measure(path, bytes));
const report = judge(measured, [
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
]);

for (const line of formatTable(report)) console.log(line);
const misplacedGames = chunksInEntry(manifest, PAGE, games);
const misplacedStream = chunksInEntry(manifest, PAGE, [STREAM_PAGE]);
// What an OBS link loads besides the entry: the stream page's code and its stylesheet.
const streamPage =
	misplacedStream.length > 0 ? new Set<string>() : new Set(lazyFiles(manifest, STREAM_PAGE, entry));
const streamBrotli = measured
	.filter(({ path }) => streamPage.has(path))
	.reduce((sum, { brotli }) => sum + brotli, 0);
const verdict = [
	...formatVerdict(report),
	...misplacedGames,
	...misplacedStream,
	`Games, each a chunk of its own outside the entry: ${games.length - misplacedGames.length} of ${games.length}.`,
	...(misplacedStream.length > 0
		? []
		: [`The stream page, a chunk of its own outside the entry, adds ${kb(streamBrotli)} brotli.`]),
].join('\n');
if (overBudget(report) || misplacedGames.length > 0 || misplacedStream.length > 0) {
	console.error(`\nThe size check failed.\n${verdict}`);
	process.exitCode = 1;
} else {
	console.log(`\n${verdict}`);
}
