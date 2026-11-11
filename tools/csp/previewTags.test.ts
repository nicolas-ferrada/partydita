import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { previewTagProblems } from './previewTags.ts';

const page = (head: string): string =>
	`<!doctype html><html><head>${head}</head><body></body></html>`;

const TITLE = '<meta property="og:title" content="Partydita">';
const DESCRIPTION = '<meta property="og:description" content="Quick games" />';

describe('previewTagProblems', () => {
	it('finds nothing wrong with each tag once, closed either way', () => {
		expect(previewTagProblems(page(TITLE + DESCRIPTION))).toEqual([]);
		expect(
			previewTagProblems(
				page(
					'<meta property="og:title" content="Partydita" />' +
						'<meta property="og:description" content="Quick games">',
				),
			),
		).toEqual([]);
	});

	it('takes any content without a double quote, an empty one too', () => {
		expect(
			previewTagProblems(
				page(
					'<meta property="og:title" content="">' +
						'<meta property="og:description" content="Juegos · Games, & más: 3/4" />',
				),
			),
		).toEqual([]);
	});

	it('names a tag the page lacks', () => {
		expect(previewTagProblems(page(TITLE))).toEqual(['The page has no og:description tag.']);
	});

	it('names a tag the page carries more than once', () => {
		expect(previewTagProblems(page(TITLE + DESCRIPTION + TITLE))).toEqual([
			'The page has 2 og:title tags, and a preview is written into one only.',
		]);
	});

	it('counts a second tag in another shape as one more', () => {
		const other = "<meta property='og:description' content='Quick games'>";
		expect(previewTagProblems(page(TITLE + DESCRIPTION + other))).toEqual([
			'The page has 2 og:description tags, and a preview is written into one only.',
		]);
	});

	it.each([
		['content before property', '<meta content="Partydita" property="og:title">'],
		['single quotes', "<meta property='og:title' content='Partydita'>"],
		['two spaces', '<meta  property="og:title" content="Partydita">'],
		['a line break', '<meta\n\tproperty="og:title"\n\tcontent="Partydita"\n/>'],
		['another attribute', '<meta property="og:title" content="Partydita" data-x="1">'],
		['a closing slash with no space', '<meta property="og:title" content="Partydita"/>'],
		['capitals', '<META property="og:title" content="Partydita">'],
	])('names a tag in another shape: %s', (_, tag) => {
		expect(previewTagProblems(page(tag + DESCRIPTION))).toEqual([
			`The page's og:title tag isn't in the shape a preview is written into: ${tag}`,
		]);
	});

	it("doesn't take another property's tag for one of them", () => {
		expect(
			previewTagProblems(
				page(
					TITLE +
						DESCRIPTION +
						'<meta property="og:title:alt" content="x">' +
						'<meta name="description" content="og:description">',
				),
			),
		).toEqual([]);
	});

	it('finds nothing wrong with the client page as written', () => {
		const html = readFileSync(resolve(import.meta.dirname, '../../apps/client/index.html'), 'utf8');
		expect(previewTagProblems(html)).toEqual([]);
	});
});
