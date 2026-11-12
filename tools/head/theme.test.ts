import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COLOR } from '../../packages/ui/src/theme.ts';
import { writePageTheme } from './theme.ts';

const CLIENT_PAGE = readFileSync(
	resolve(import.meta.dirname, '../../apps/client/index.html'),
	'utf8',
);

describe('writePageTheme', () => {
	it("writes the client page's theme color, the sky's top, from the theme", () => {
		expect(writePageTheme(CLIENT_PAGE)).toContain(
			`<meta name="theme-color" content="${COLOR.skyTop}" />`,
		);
	});

	it('leaves no color the page names unwritten', () => {
		expect(writePageTheme(CLIENT_PAGE)).not.toMatch(/%theme:/);
	});

	it('refuses a role the theme lacks, so that a build never ships a placeholder', () => {
		expect(() => writePageTheme('<meta content="%theme:nowhere%" />')).toThrow(/nowhere/);
	});
});
