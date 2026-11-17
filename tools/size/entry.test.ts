import { describe, expect, it } from 'vitest';
import {
	entryFiles,
	gamesInEntry,
	heaviest,
	lazyFiles,
	piecesInPlaza,
	textsInEntry,
	type Manifest,
} from './entry.ts';

// Shaped like the manifest Vite writes for a page whose entry imports a vendor chunk, and loads a
// game and the plaza with import(). The entry's stylesheet refers to a font. The plaza shares a
// chunk with the entry and refers to an image.
const manifest: Manifest = {
	'index.html': {
		file: 'assets/index-a1.js',
		isEntry: true,
		imports: ['_vendor-b2.js'],
		dynamicImports: ['games/quiz/src/index.ts', 'packages/plaza/src/index.ts'],
		css: ['assets/index-c3.css'],
		assets: ['assets/roboto-m4.woff2'],
	},
	'_vendor-b2.js': {
		file: 'assets/vendor-b2.js',
		imports: ['_theme-d4.js'],
		css: ['assets/vendor-e5.css'],
	},
	'_theme-d4.js': { file: 'assets/theme-d4.js' },
	'games/quiz/src/index.ts': {
		file: 'assets/quiz-f6.js',
		isDynamicEntry: true,
		imports: ['index.html', '_vendor-b2.js', '_cards-g7.js'],
		css: ['assets/quiz-h8.css'],
	},
	'_cards-g7.js': { file: 'assets/cards-g7.js' },
	'packages/plaza/src/index.ts': {
		file: 'assets/plaza-i9.js',
		isDynamicEntry: true,
		imports: ['index.html', '_vendor-b2.js', '_three-j1.js'],
		dynamicImports: ['games/quiz/src/index.ts'],
		assets: ['assets/facades-k2.webp'],
	},
	'_three-j1.js': { file: 'assets/three-j1.js', assets: ['assets/logo-l3.svg'] },
	'packages/plaza/src/assets/facades.webp': { file: 'assets/facades-k2.webp' },
};

describe('entryFiles', () => {
	it('takes the page, its entry module, its static imports, transitively, their CSS and the files they refer to, as its fonts', () => {
		expect(entryFiles(manifest, 'index.html')).toEqual([
			'index.html',
			'assets/index-a1.js',
			'assets/index-c3.css',
			'assets/vendor-b2.js',
			'assets/vendor-e5.css',
			'assets/theme-d4.js',
			'assets/roboto-m4.woff2',
		]);
	});

	it('leaves out the lazy chunks, with their CSS and the chunks only they import', () => {
		const entry = entryFiles(manifest, 'index.html');
		for (const lazy of [
			'assets/quiz-f6.js',
			'assets/quiz-h8.css',
			'assets/cards-g7.js',
			'assets/plaza-i9.js',
			'assets/three-j1.js',
			'assets/facades-k2.webp',
		]) {
			expect(entry).not.toContain(lazy);
		}
	});

	it('counts a chunk once, however many chunks import it', () => {
		const shared: Manifest = {
			'index.html': { file: 'assets/index.js', isEntry: true, imports: ['_a.js', '_b.js'] },
			'_a.js': { file: 'assets/a.js', imports: ['_b.js', 'index.html'] },
			'_b.js': { file: 'assets/b.js', imports: ['_a.js'] },
		};
		expect(entryFiles(shared, 'index.html')).toEqual([
			'index.html',
			'assets/index.js',
			'assets/a.js',
			'assets/b.js',
		]);
	});

	it('fails on a page that is no entry of the manifest', () => {
		expect(() => entryFiles(manifest, 'other.html')).toThrow(
			'other.html is not an entry of the build manifest',
		);
		expect(() => entryFiles(manifest, '_vendor-b2.js')).toThrow(
			'_vendor-b2.js is not an entry of the build manifest',
		);
	});

	it('fails on an import the manifest has no chunk for', () => {
		const broken: Manifest = {
			'index.html': { file: 'assets/index.js', isEntry: true, imports: ['_gone.js'] },
		};
		expect(() => entryFiles(broken, 'index.html')).toThrow(
			'The build manifest has no chunk _gone.js',
		);
	});
});

describe('lazyFiles', () => {
	const entry = entryFiles(manifest, 'index.html');

	it('takes the lazy chunk, its static imports, transitively, and the assets their code refers to', () => {
		expect(lazyFiles(manifest, 'packages/plaza/src/index.ts', entry)).toEqual([
			'assets/plaza-i9.js',
			'assets/three-j1.js',
			'assets/facades-k2.webp',
			'assets/logo-l3.svg',
		]);
	});

	it('leaves out what is loaded already, and the chunks it loads later in turn', () => {
		const plaza = lazyFiles(manifest, 'packages/plaza/src/index.ts', entry);
		for (const loaded of [
			'index.html',
			'assets/index-a1.js',
			'assets/vendor-b2.js',
			'assets/roboto-m4.woff2',
			'assets/quiz-f6.js',
		]) {
			expect(plaza).not.toContain(loaded);
		}
	});

	it('takes the CSS of a lazy chunk', () => {
		expect(lazyFiles(manifest, 'games/quiz/src/index.ts', entry)).toEqual([
			'assets/quiz-f6.js',
			'assets/quiz-h8.css',
			'assets/cards-g7.js',
		]);
	});

	it('fails on a key that is no lazy chunk', () => {
		expect(() => lazyFiles(manifest, 'index.html', entry)).toThrow(
			'index.html is not a lazy chunk of the build manifest',
		);
		expect(() => lazyFiles(manifest, 'packages/gone/src/index.ts', entry)).toThrow(
			'packages/gone/src/index.ts is not a lazy chunk of the build manifest',
		);
	});
});

describe('gamesInEntry', () => {
	it('finds nothing wrong with a game that is a lazy chunk of its own', () => {
		expect(gamesInEntry(manifest, 'index.html', ['games/quiz/src/index.ts'])).toEqual([]);
		expect(gamesInEntry(manifest, 'index.html', [])).toEqual([]);
	});

	it('finds a game with no chunk of its own, as one bundled with the entry', () => {
		expect(gamesInEntry(manifest, 'index.html', ['games/impostor/src/index.ts'])).toEqual([
			"games/impostor/src/index.ts isn't a chunk of its own: load it with a deferred import(), as the registry does",
		]);
	});

	it('finds a game that the entry imports too, even if something else loads it later', () => {
		const eager: Manifest = {
			...manifest,
			'index.html': {
				...manifest['index.html'],
				file: 'assets/index-a1.js',
				imports: ['games/quiz/src/index.ts'],
			},
		};
		expect(gamesInEntry(eager, 'index.html', ['games/quiz/src/index.ts'])).toEqual([
			'games/quiz/src/index.ts loads with the entry',
		]);
	});
});

describe('piecesInPlaza', () => {
	const PLAZA = 'packages/plaza/src/index.ts';
	const DUSK = 'packages/plaza/src/dressings/dusk.ts';
	/** The manifest with the plaza loading a dressing as a chunk of its own, or importing it. */
	const withDusk = (eager: boolean): Manifest => ({
		...manifest,
		[PLAZA]: {
			file: 'assets/plaza-i9.js',
			isDynamicEntry: true,
			imports: ['_three-j1.js', ...(eager ? [DUSK] : [])],
			dynamicImports: eager ? [] : [DUSK],
		},
		[DUSK]: { file: 'assets/dusk-m5.js', isDynamicEntry: true, imports: [PLAZA] },
	});

	it('finds nothing wrong with a dressing that is a lazy chunk of its own', () => {
		expect(piecesInPlaza(withDusk(false), 'index.html', PLAZA, [DUSK])).toEqual([]);
	});

	it('finds one that the plaza imports with its own code', () => {
		expect(piecesInPlaza(withDusk(true), 'index.html', PLAZA, [DUSK])).toEqual([
			`${DUSK} loads with the plaza`,
		]);
	});

	it('finds one with no chunk of its own', () => {
		expect(piecesInPlaza(manifest, 'index.html', PLAZA, [DUSK])).toEqual([
			`${DUSK} isn't a chunk of its own: load it with import()`,
		]);
	});
});

describe('textsInEntry', () => {
	const EN = 'packages/core/src/i18n/en.ts';
	const ES = 'packages/core/src/i18n/es.ts';
	/** The manifest with the entry loading each language's texts as a chunk of its own. */
	const lazyTexts: Manifest = {
		...manifest,
		'index.html': {
			...manifest['index.html'],
			file: 'assets/index-a1.js',
			dynamicImports: [EN, ES],
		},
		[EN]: { file: 'assets/en-n1.js', isDynamicEntry: true },
		[ES]: { file: 'assets/es-o2.js', isDynamicEntry: true },
	};

	it('finds nothing wrong with each language’s texts in a lazy chunk of its own', () => {
		expect(textsInEntry(lazyTexts, 'index.html', [EN, ES])).toEqual([]);
	});

	it('finds the texts the entry imports, as both languages’ bundled with it', () => {
		const bundled: Manifest = {
			...manifest,
			'index.html': { ...manifest['index.html'], file: 'assets/index-a1.js' },
		};
		expect(textsInEntry(bundled, 'index.html', [EN, ES])).toEqual([
			`${EN} isn't a chunk of its own: load a language's texts with import(), one at a time`,
			`${ES} isn't a chunk of its own: load a language's texts with import(), one at a time`,
		]);
	});

	it('finds a language’s texts the entry loads up front, even as a chunk of its own', () => {
		const eager: Manifest = {
			...lazyTexts,
			'index.html': { ...lazyTexts['index.html'], file: 'assets/index-a1.js', imports: [ES] },
		};
		expect(textsInEntry(eager, 'index.html', [EN, ES])).toEqual([`${ES} loads with the entry`]);
	});
});

describe('heaviest', () => {
	const sizes: Record<string, number> = { 'en.js': 8_800, 'es.js': 9_700, 'shared.js': 500 };
	const size = (path: string): number => sizes[path] ?? 0;

	it('takes the set whose files weigh the most together', () => {
		expect(heaviest([['en.js'], ['es.js']], size)).toEqual(['es.js']);
		expect(heaviest([['en.js', 'shared.js', 'shared.js'], ['es.js']], size)).toEqual([
			'en.js',
			'shared.js',
			'shared.js',
		]);
	});

	it('takes none of none', () => {
		expect(heaviest([], size)).toEqual([]);
	});
});
