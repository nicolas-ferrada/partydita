import { describe, expect, it } from 'vitest';
import { entryFiles, type Manifest } from './entry.ts';

// Shaped like the manifest Vite writes for a page whose entry imports a vendor chunk, and loads a
// game and the plaza with import().
const manifest: Manifest = {
	'index.html': {
		file: 'assets/index-a1.js',
		isEntry: true,
		imports: ['_vendor-b2.js'],
		dynamicImports: ['games/quiz/src/index.ts', 'packages/plaza/src/index.ts'],
		css: ['assets/index-c3.css'],
	},
	'_vendor-b2.js': {
		file: 'assets/vendor-b2.js',
		imports: ['_theme-d4.js'],
		css: ['assets/vendor-e5.css'],
	},
	'_theme-d4.js': { file: 'assets/theme-d4.js' },
	'games/quiz/src/index.ts': {
		file: 'assets/quiz-f6.js',
		imports: ['index.html', '_vendor-b2.js', '_cards-g7.js'],
		css: ['assets/quiz-h8.css'],
	},
	'_cards-g7.js': { file: 'assets/cards-g7.js' },
	'packages/plaza/src/index.ts': {
		file: 'assets/plaza-i9.js',
		imports: ['index.html'],
		dynamicImports: ['games/quiz/src/index.ts'],
	},
};

describe('entryFiles', () => {
	it('takes the page, its entry module, its static imports, transitively, and their CSS', () => {
		expect(entryFiles(manifest, 'index.html')).toEqual([
			'index.html',
			'assets/index-a1.js',
			'assets/index-c3.css',
			'assets/vendor-b2.js',
			'assets/vendor-e5.css',
			'assets/theme-d4.js',
		]);
	});

	it('leaves out the lazy chunks, with their CSS and the chunks only they import', () => {
		const entry = entryFiles(manifest, 'index.html');
		for (const lazy of [
			'assets/quiz-f6.js',
			'assets/quiz-h8.css',
			'assets/cards-g7.js',
			'assets/plaza-i9.js',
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
