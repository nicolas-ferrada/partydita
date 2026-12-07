// The Portuguese texts still in English: how many, file by file, for the tickets that translate them;
// and that production offers Portuguese only once none is. Every Portuguese locale file in the
// workspace is read with the English and Spanish ones beside it.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';
import { offeredLocales } from '../../packages/core/src/i18n/locale.ts';
import { readWorkspace } from '../layers/workspace.ts';
import { fillers, offerProblems, textCount, type LocaleExport } from './fillers.ts';

describe('fillers', () => {
	it('are the Portuguese texts that say what English does where Spanish doesn’t', () => {
		const en = { hello: 'Hello', app: 'Partydita', bye: 'Bye', count: '{n}' };
		const es = { hello: 'Hola', app: 'Partydita', bye: 'Chao', count: '{n}' };
		const pt = { hello: 'Hello', app: 'Partydita', bye: 'Tchau', count: '{n}' };
		expect(fillers(en, es, pt)).toEqual(['hello']);
	});

	it('read a single text, as a game’s name, as one with an empty key', () => {
		expect(fillers('Trivia night', 'Noche de trivia', 'Trivia night')).toEqual(['']);
		expect(fillers('Trivia', 'Trivia', 'Trivia')).toEqual([]);
		expect(textCount('Trivia')).toBe(1);
	});
});

describe('offerProblems', () => {
	const files = [
		{ path: 'games/quiz/src/texts/pt.ts', fillers: ['ready', 'turn'] },
		{ path: 'games/quiz/src/name/pt.ts', fillers: [] },
	];

	it('names each text still in English where a build offers Portuguese', () => {
		expect(offerProblems(['es', 'en', 'pt'], files)).toEqual([
			'games/quiz/src/texts/pt.ts ready',
			'games/quiz/src/texts/pt.ts turn',
		]);
	});

	it('names none where a build doesn’t offer it, or where none is left', () => {
		expect(offerProblems(['es', 'en'], files)).toEqual([]);
		expect(offerProblems(['es', 'en', 'pt'], [{ path: 'pt.ts', fillers: [] }])).toEqual([]);
	});
});

const ROOT = resolve(import.meta.dirname, '../..');

/** A locale file's one export, which a test fails on if it has another. */
async function exportOf(path: string): Promise<LocaleExport> {
	const module = (await import(pathToFileURL(join(ROOT, path)).href)) as Record<string, unknown>;
	const values = Object.values(module);
	if (values.length !== 1) throw new Error(`${path} exports ${values.length} values, not one`);
	return values[0] as LocaleExport;
}

/** Every Portuguese locale file, with how many texts it has and which are still in English. */
async function readPortuguese() {
	const paths = readWorkspace(ROOT)
		.files.map(({ path }) => path)
		.filter((path) => path.endsWith('/pt.ts'));
	return Promise.all(
		paths.map(async (path) => {
			const beside = (language: string) => exportOf(`${dirname(path)}/${language}.ts`);
			const [en, es, pt] = await Promise.all([beside('en'), beside('es'), beside('pt')]);
			return { path, texts: textCount(pt), fillers: fillers(en, es, pt) };
		}),
	);
}

// Read once for the cases below: each file loads a game's texts, and some of game-kit with them.
let read: ReturnType<typeof readPortuguese> | undefined;
const portuguese = () => (read ??= readPortuguese());

// Loading them compiles some of game-kit's components, which a busy machine takes a while for.
const READ_MS = 60_000;

describe('the Portuguese texts', () => {
	it(
		'are read from every locale file the app has in Portuguese, each with English and Spanish beside it',
		async () => {
			const paths = (await portuguese()).map(({ path }) => path);
			expect(paths).toContain('packages/core/src/i18n/pt.ts');
			expect(paths).toContain('games/quiz/src/texts/pt.ts');
		},
		READ_MS,
	);

	it(
		'report how many are still in English, until they’re translated',
		async () => {
			const files = await portuguese();
			const left = files.filter(({ fillers }) => fillers.length > 0);
			const count = left.reduce((sum, { fillers }) => sum + fillers.length, 0);
			const total = files.reduce((sum, { texts }) => sum + texts, 0);
			console.info(
				[
					`Portuguese texts still in English: ${count} of ${total}, in ${left.length} of ${files.length} files.`,
					...left.map(({ path, fillers }) => `  ${path}: ${fillers.length}`),
				].join('\n'),
			);
			expect(count).toBeLessThanOrEqual(total);
		},
		READ_MS,
	);

	it(
		'are all translated where production offers Portuguese',
		async () => {
			const env = parseEnv(readFileSync(join(ROOT, 'apps/client/.env.production'), 'utf8'));
			const offered = offeredLocales(env.VITE_EXTRA_LOCALES);
			expect(offerProblems(offered, await portuguese())).toEqual([]);
		},
		READ_MS,
	);
});
