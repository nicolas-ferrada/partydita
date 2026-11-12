// No component writes a color as it is outside the list of those not yet moved to the theme, and
// the list names only those that still do, so that it only shrinks.
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readWorkspace } from '../layers/workspace.ts';
import { RAW_COLOR_FILES } from './allowed.ts';
import { rawColors } from './raw.ts';

describe('rawColors', () => {
	it('finds a hex color of any length, and one with its numbers written in a function', () => {
		const source = [
			'.a { color: #fff; border-color: #FFD166aa; }',
			'.b { background: rgb(29 20 64 / 80%); box-shadow: 0 0 2px rgba(0,0,0,.3); }',
			'.c { color: hsl(330 100% 68%); outline-color: #0b62d6; }',
			"<path fill={hover ? '#FF5DA2' : PALETTE.pink} />",
		].join('\n');
		expect(rawColors(source)).toEqual([
			{ line: 1, text: '#fff' },
			{ line: 1, text: '#FFD166aa' },
			{ line: 2, text: 'rgb(2' },
			{ line: 2, text: 'rgba(0' },
			{ line: 3, text: 'hsl(3' },
			{ line: 3, text: '#0b62d6' },
			{ line: 4, text: '#FF5DA2' },
		]);
	});

	it('takes what reads the theme for none', () => {
		const source = [
			'.a { color: var(--ui-text); background: rgb(var(--ui-ink-rgb) / 14%); }',
			'.b { background: rgba(var(--kit-pink-rgb), 0.1); }',
			'{#each rows as row (row.id)}{#if row.added}&#8217;{/if}{/each}',
			'<a href="#top">x</a> <b>#12345</b> <i>#abcdefg</i>',
		].join('\n');
		expect(rawColors(source)).toEqual([]);
	});
});

describe('the components', () => {
	const root = resolve(import.meta.dirname, '../..');
	const components = readWorkspace(root).files.filter(({ path }) => path.endsWith('.svelte'));
	const writing = components
		.filter(({ source }) => rawColors(source).length > 0)
		.map(({ path }) => path);
	const allowed = new Set(RAW_COLOR_FILES);

	it('write no color as it is outside the list of those not yet moved to the theme', () => {
		const found = components.flatMap(({ path, source }) =>
			allowed.has(path)
				? []
				: rawColors(source).map(({ line, text }) => `${path}:${line}: ${text}`),
		);
		expect(found).toEqual([]);
	});

	it('leave on the list only those that still write one, once each, in order', () => {
		expect(RAW_COLOR_FILES.filter((path) => !writing.includes(path))).toEqual([]);
		expect([...RAW_COLOR_FILES].sort()).toEqual(RAW_COLOR_FILES);
		expect(allowed.size).toBe(RAW_COLOR_FILES.length);
	});
});
