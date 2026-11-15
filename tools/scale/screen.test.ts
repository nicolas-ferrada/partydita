// No component reads the screen's size where the interface's is meant, on a big computer's screen,
// where the page's zoom draws the interface bigger: its viewport units divide by the page's scale,
// and its media queries stay under the least a big screen lays out as.
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DESIGNED_AT } from '../../apps/client/src/pageLayout.ts';
import { readWorkspace } from '../layers/workspace.ts';
import { queriesPast, unscaledViewportUnits } from './screen.ts';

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

describe('queriesPast', () => {
	const least = { width: 1280, height: 720 };

	it('finds a media query on a width or a height the least layout reaches', () => {
		const source = [
			'@media (min-width: 1400px) { .a { gap: 0; } }',
			'@media (max-height: 720px) and (min-width: 600px) { .b { gap: 0; } }',
		].join('\n');
		expect(queriesPast(source, least)).toEqual([
			{ line: 1, text: '(min-width: 1400px)' },
			{ line: 2, text: '(max-height: 720px)' },
		]);
	});

	it('takes one under it, and any other query, for none', () => {
		const source = [
			'@media (max-height: 699px) { .a { gap: 0; } }',
			'@media (min-width: 600px) { .b { gap: 0; } }',
			'@media (prefers-reduced-motion: reduce) { .c { gap: 0; } }',
			'.d { max-width: 1440px; }',
		].join('\n');
		expect(queriesPast(source, least)).toEqual([]);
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

	it('query no width or height a big screen’s interface lays out at', () => {
		const found = components.flatMap(({ path, source }) =>
			queriesPast(source, DESIGNED_AT).map(({ line, text }) => `${path}:${line}: ${text}`),
		);
		expect(found).toEqual([]);
	});
});
