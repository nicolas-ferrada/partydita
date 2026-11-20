import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COLOR, themeProperties } from '../../packages/ui/src/theme.ts';
import { writePageTheme, writeStyleTheme } from './theme.ts';

const CLIENT_PAGE = readFileSync(
	resolve(import.meta.dirname, '../../apps/client/index.html'),
	'utf8',
);

const SPLASH_STYLE = readFileSync(
	resolve(import.meta.dirname, '../../apps/client/src/splash.css'),
	'utf8',
);

describe('writePageTheme', () => {
	it("writes the client page's theme color, the sky's top, from the theme", () => {
		expect(writePageTheme(CLIENT_PAGE)).toContain(
			`<meta name="theme-color" content="${COLOR.skyTop}" />`,
		);
	});

	it('tells Dark Reader the page has a dark theme of its own, so that it leaves its colors', () => {
		expect(CLIENT_PAGE).toContain('<meta name="darkreader-lock" />');
	});

	it('leaves no color the page names unwritten', () => {
		expect(writePageTheme(CLIENT_PAGE)).not.toMatch(/%theme:/);
	});

	it('refuses a role the theme lacks, so that a build never ships a placeholder', () => {
		expect(() => writePageTheme('<meta content="%theme:nowhere%" />')).toThrow(/nowhere/);
	});
});

describe('writeStyleTheme', () => {
	it('writes in the value of each custom property a stylesheet reads, from the theme', () => {
		const sky = themeProperties('phone')['--ui-sky'];
		expect(
			writeStyleTheme('.a { background: var(--ui-sky-bottom) var( --ui-sky ); color: red; }'),
		).toBe(`.a { background: ${COLOR.skyBottom} ${sky}; color: red; }`);
	});

	it("writes the splash's sky from the theme, leaving none of its properties unwritten", () => {
		const written = writeStyleTheme(SPLASH_STYLE);
		expect(written).toContain(themeProperties('phone')['--ui-sky']);
		expect(written).not.toMatch(/--ui-/);
	});

	it('refuses a property the theme lacks', () => {
		expect(() => writeStyleTheme('.a { color: var(--ui-nowhere); }')).toThrow(/--ui-nowhere/);
	});

	it("refuses a property the layouts differ in, which the page can't know before its script", () => {
		expect(() => writeStyleTheme('.a { border-radius: var(--ui-radius-card); }')).toThrow(
			/--ui-radius-card/,
		);
	});
});
