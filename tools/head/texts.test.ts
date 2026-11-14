import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../../packages/core/src/i18n/en.ts';
import { es } from '../../packages/core/src/i18n/es.ts';
import { previewTagProblems } from '../csp/previewTags.ts';
import { writePageTexts } from './texts.ts';

const CLIENT_PAGE = readFileSync(
	resolve(import.meta.dirname, '../../apps/client/index.html'),
	'utf8',
);

/** The content of a page's meta tag whose `attribute` is `value`, as a browser reads it. */
function metaContent(html: string, attribute: string, value: string): string | undefined {
	const tag = new RegExp(`<meta ${attribute}="${value}" content="([^"]*)"`).exec(html);
	return tag?.[1]
		?.replaceAll('&quot;', '"')
		.replaceAll('&lt;', '<')
		.replaceAll('&gt;', '>')
		.replaceAll('&amp;', '&');
}

describe('writePageTexts', () => {
	const written = writePageTexts(CLIENT_PAGE);

	it("writes the client page's description in Spanish, then English, from the locale files", () => {
		expect(metaContent(written, 'name', 'description')).toBe(
			`${es['page.description']} · ${en['page.description']}`,
		);
	});

	it("writes the client page's og:description in Spanish, then English, from the locale files", () => {
		expect(metaContent(written, 'property', 'og:description')).toBe(
			`${es['page.shortDescription']} · ${en['page.shortDescription']}`,
		);
	});

	it("leaves the client page's preview tags in the shape a preview is written into", () => {
		expect(previewTagProblems(written)).toEqual([]);
	});

	it("names the splash's logo by the app's name, which every language says alike", () => {
		expect(en['app.name']).toBe(es['app.name']);
		expect(written).toContain(`alt="${en['app.name']}"`);
	});

	it('leaves no text of the client page unwritten', () => {
		expect(written).not.toMatch(/%text:/);
	});

	it('writes each text the page names, in each language in order', () => {
		const languages = [
			{ a: 'A1', b: 'B1' },
			{ a: 'A2', b: 'B2' },
			{ a: 'A3', b: 'B3' },
		];
		expect(writePageTexts('<p>%text:a%</p><p>%text:b% %text:a%</p>', languages)).toBe(
			'<p>A1 · A2 · A3</p><p>B1 · B2 · B3 A1 · A2 · A3</p>',
		);
	});

	it('writes a text the languages say alike once', () => {
		const languages = [
			{ a: 'A', b: 'B1' },
			{ a: 'A', b: 'B2' },
			{ a: 'A', b: 'B1' },
		];
		expect(writePageTexts('<p>%text:a%</p><p>%text:b%</p>', languages)).toBe(
			'<p>A</p><p>B1 · B2</p>',
		);
	});

	it('escapes a text for an HTML attribute', () => {
		const languages = [{ k: 'Tom & "Jerry"' }, { k: '<b>' }];
		expect(writePageTexts('<meta name="description" content="%text:k%">', languages)).toBe(
			'<meta name="description" content="Tom &amp; &quot;Jerry&quot; · &lt;b&gt;">',
		);
	});

	it('leaves the rest of the page as it is, environment variables included', () => {
		const page = '<meta property="og:image" content="%VITE_SITE_ORIGIN%/og.png" />';
		expect(writePageTexts(page, [{ k: 'x' }])).toBe(page);
	});

	it.each([
		['no language has', 'missing'],
		['one language lacks', 'only'],
		['every object inherits', 'constructor'],
	])('fails on a key %s', (_, key) => {
		expect(() => writePageTexts(`<p>%text:${key}%</p>`, [{ only: 'x' }, {}])).toThrow(
			`The page names a text a locale file lacks: ${key}`,
		);
	});
});
