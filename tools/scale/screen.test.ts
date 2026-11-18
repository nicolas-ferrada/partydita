// No component reads the screen's size where the interface's is meant, wherever the page's zoom draws
// the interface bigger: its viewport units divide by the page's scale, none of its media queries
// asks about a width or a height, and the heights it asks the page's root about are the page's
// layout's own.
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SHORT_AT } from '../../apps/client/src/pageLayout.ts';
import { readWorkspace } from '../layers/workspace.ts';
import { shortHeights, sizeQueries, unscaledViewportUnits } from './screen.ts';

describe('unscaledViewportUnits', () => {
	it('finds a length in any of the viewport’s units', () => {
		const source = [
			'.a { min-height: 100vh; min-height: 100dvh; width: 30vw; }',
			'.b { height: 50svh; max-height: 9.5lvh; font-size: min(6vw, 4vmin); inset: 2vmax; }',
		].join('\n');
		expect(unscaledViewportUnits(source)).toEqual([
			{ line: 1, text: '100vh' },
			{ line: 1, text: '100dvh' },
			{ line: 1, text: '30vw' },
			{ line: 2, text: '50svh' },
			{ line: 2, text: '9.5lvh' },
			{ line: 2, text: '6vw' },
			{ line: 2, text: '4vmin' },
			{ line: 2, text: '2vmax' },
		]);
	});

	it('takes one its line divides by the page’s scale for none', () => {
		const source = [
			'.a { min-height: calc(100dvh / var(--ui-scale)); }',
			'.b { font-size: clamp(1rem, min(3.5vw, 4vh) / var( --ui-scale ), 1.375rem); }',
			'.c { width: min(100%, max(160px, (100vh / var(--ui-scale) - var(--chrome)) * 9 / 16)); }',
		].join('\n');
		expect(unscaledViewportUnits(source)).toEqual([]);
	});

	it('takes no class or word for one, nor what a feature query asks about', () => {
		expect(unscaledViewportUnits('<div class="h-100vh nav100vw">10 vh, svh</div>')).toEqual([]);
		expect(unscaledViewportUnits('@supports (height: 100dvh) {')).toEqual([]);
	});
});

describe('sizeQueries', () => {
	it('finds every media query on a width or a height, however small', () => {
		const source = [
			'@media (min-width: 1400px) { .a { gap: 0; } }',
			'@media (max-height: 500px) and (min-width: 320px) { .b { gap: 0; } }',
		].join('\n');
		expect(sizeQueries(source)).toEqual([
			{ line: 1, text: '(min-width: 1400px)' },
			{ line: 2, text: '(max-height: 500px)' },
			{ line: 2, text: '(min-width: 320px)' },
		]);
	});

	it('takes any other query, and a size outside one, for none', () => {
		const source = [
			'@media (prefers-reduced-motion: reduce) { .c { gap: 0; } }',
			'@media (pointer: coarse) { .c { gap: 0; } }',
			'.d { max-width: 1440px; }',
		].join('\n');
		expect(sizeQueries(source)).toEqual([]);
	});
});

describe('shortHeights', () => {
	it('finds each height the page’s root is asked about', () => {
		const source = [
			":global(html[data-short~='700']) .a { gap: 0; }",
			':global(html[data-short~="500"]) .b, :global(html[data-short~=640]) .c { gap: 0; }',
			":global(html[data-layout='computer']) .d { gap: 0; }",
		].join('\n');
		expect(shortHeights(source)).toEqual([
			{ line: 1, text: '700' },
			{ line: 2, text: '500' },
			{ line: 2, text: '640' },
		]);
	});
});

describe('the components', () => {
	const root = resolve(import.meta.dirname, '../..');
	const components = readWorkspace(root).files.filter(({ path }) => path.endsWith('.svelte'));

	it('divide every viewport unit by the page’s scale', () => {
		const found = components.flatMap(({ path, source }) =>
			unscaledViewportUnits(source).map(({ line, text }) => `${path}:${line}: ${text}`),
		);
		expect(found).toEqual([]);
	});

	it('query no width or height', () => {
		const found = components.flatMap(({ path, source }) =>
			sizeQueries(source).map(({ line, text }) => `${path}:${line}: ${text}`),
		);
		expect(found).toEqual([]);
	});

	it('ask the page’s root only about the heights its layout says', () => {
		const asked = components.flatMap(({ path, source }) =>
			shortHeights(source).map(({ line, text }) => ({ where: `${path}:${line}`, height: text })),
		);
		expect(asked.length).toBeGreaterThan(0);
		const said: readonly string[] = SHORT_AT.map(String);
		expect(asked.filter(({ height }) => !said.includes(height))).toEqual([]);
	});
});
