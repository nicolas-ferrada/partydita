// The size check: fails if the client's entry, counted with the texts of its larger language that its
// first screen waits for, or its plaza is over its budget, if a game or a language's texts load with
// the entry rather than as a chunk of its own, if the entry's code names a text that comes after the
// first screen, or if a dressing of the plaza's table or its piñata loads with the plaza, listing
// every built file's size.
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { enLater } from '../packages/core/src/i18n/later/en.ts';
import { LOCALES } from '../packages/core/src/i18n/locale.ts';
import { ENTRY_BUDGET, PLAZA_BUDGET } from './size/budget.ts';
import { readBuild } from './size/build.ts';
import {
	dressingModule,
	DRESSINGS,
	gameModule,
	laterTextsModule,
	PAGE,
	PINATA,
	PLAZA,
	textsModule,
} from './size/client.ts';
import {
	entryFiles,
	gamesInEntry,
	heaviest,
	lazyFiles,
	piecesInPlaza,
	textsInEntry,
} from './size/entry.ts';
import { measure } from './size/measure.ts';
import { formatTable, formatVerdict, judge, overBudget } from './size/report.ts';
import { keysNamed } from './size/texts.ts';
import { BUILD_NUMBER_SETTING } from './version/buildNumber.ts';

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

// The build's number, pinned: the entry names it, and its chunks' names follow their contents, so a
// build numbered by its time weighs a few bytes more or less each time. Thirteen digits, as a number
// by the time has, so that the entry weighs as a deployed one does.
const MEASURED_BUILD = '1765584000000';

console.log('Building the client...');
const { manifest, files } = readBuild(root, undefined, { [BUILD_NUMBER_SETTING]: MEASURED_BUILD });
const entry = entryFiles(manifest, PAGE);
const measured = files.map(({ path, bytes }) => measure(path, bytes));
const brotliOf = new Map(measured.map(({ path, brotli }) => [path, brotli]));
// The first screen waits for the texts of the player's language that it shows, which load after the
// entry, one language at a time: the entry counts the larger language's. The rest come after it.
const texts = LOCALES.map(textsModule);
const laterTexts = LOCALES.map(laterTextsModule);
const strayTexts = textsInEntry(manifest, PAGE, [...texts, ...laterTexts]);
const language =
	strayTexts.length === 0
		? heaviest(
				texts.map((key) => lazyFiles(manifest, key, entry)),
				(path) => brotliOf.get(path) ?? 0,
			)
		: [];
const report = judge(measured, [
	{
		subject: 'The entry',
		heading:
			"Entry, loaded before the app is interactive, its fonts, and its larger language's first screen's texts",
		paths: [...entry, ...language],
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
const misplaced = gamesInEntry(manifest, PAGE, games);
const dressed = piecesInPlaza(manifest, PAGE, PLAZA, dressings);
const hung = piecesInPlaza(manifest, PAGE, PLAZA, [PINATA]);
// A text the entry's code names would be empty until the texts that come after the first screen
// came: every language has the same keys, so English's say which they are.
const entryCode = entry
	.filter((path) => path.endsWith('.js'))
	.map((path) => new TextDecoder().decode(files.find((file) => file.path === path)?.bytes))
	.join('\n');
const named = keysNamed(entryCode, Object.keys(enLater)).map(
	(key) =>
		`The entry's code names ${key}, a text that comes after the first screen: move it to the first screen's texts in every language.`,
);
const textsCount = texts.length + laterTexts.length;
const verdict = [
	...formatVerdict(report),
	...strayTexts,
	`Languages' texts, the first screen's and those after it, each a chunk of its own outside the entry: ${textsCount - strayTexts.length} of ${textsCount}.`,
	...named,
	`Texts that come after the first screen, none named by the entry's code: ${named.length === 0 ? 'yes' : 'no'}.`,
	...misplaced,
	`Games, each a chunk of its own outside the entry: ${games.length - misplaced.length} of ${games.length}.`,
	...dressed,
	`The table's dressings, each a chunk of its own outside the plaza: ${dressings.length - dressed.length} of ${dressings.length}.`,
	...hung,
	`The piñata, a chunk of its own outside the plaza: ${hung.length === 0 ? 'yes' : 'no'}.`,
].join('\n');
if (
	overBudget(report) ||
	strayTexts.length > 0 ||
	named.length > 0 ||
	misplaced.length > 0 ||
	dressed.length > 0 ||
	hung.length > 0
) {
	console.error(`\nThe size check failed.\n${verdict}`);
	process.exitCode = 1;
} else {
	console.log(`\n${verdict}`);
}
