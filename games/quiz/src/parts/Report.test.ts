// A revealed question's line with its report, drawn to HTML, in English and Spanish: the flag for
// those with a seat, its three reasons in place under it while open, and the flag filled once the
// room took the report, still reachable.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { playOf, reportingOf, translatorOf } from '../fixtures';
import type { Reporting } from '../report';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Report from './Report.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

const line = createRawSnippet(() => ({ render: () => '<p class="says-this">Next question</p>' }));

/** The line of question 3, as `reporting` stands, without the markers Svelte leaves. */
const draw = (
	reporting: Reporting,
	{ seated = true, texts = t }: { seated?: boolean; texts?: typeof t } = {},
): string =>
	render(Report, {
		props: { play: playOf(texts), reporting, index: 3, seated, children: line },
	}).body.replace(/<!--.*?-->/g, '');

/** The flag's button, or undefined for none. */
const flagOf = (html: string): string | undefined =>
	/<button[^>]*class="flag[^"]*"[^>]*>/.exec(html)?.[0];

/** The reasons as they read, in order. */
const reasonsOf = (html: string): string[] =>
	[...html.matchAll(/<button[^>]*class="reason[^"]*"[^>]*>([^<]*)<\/button>/g)].map(([, text]) =>
		(text ?? '').trim(),
	);

describe('a question’s report', () => {
	it('shows its line with the flag at its end, named for screen readers, its reasons closed', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(reportingOf(), { texts });
			expect(html, language).toContain('Next question');
			const flag = flagOf(html);
			expect(flag, language).toContain(`aria-label="${texts('report.title')}"`);
			expect(flag, language).toContain('aria-expanded="false"');
			expect(flag, language).toContain('aria-disabled="false"');
			expect(reasonsOf(html), language).toEqual([]);
		}
	});

	it('opens its three reasons under the flag, under their title, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(reportingOf({ open: 3 }), { texts });
			expect(flagOf(html), language).toContain('aria-expanded="true"');
			expect(reasonsOf(html), language).toEqual([
				texts('report.wrong'),
				texts('report.unclear'),
				texts('report.other'),
			]);
			expect(html, language).toMatch(
				new RegExp(`<p id="[^"]*" class="title[^"]*">${texts('report.title')}</p>`),
			);
			// Under the line, after the flag.
			expect(html.indexOf('class="reasons'), language).toBeGreaterThan(html.indexOf('class="flag'));
		}
		expect(reasonsOf(draw(reportingOf({ open: 3 }), { texts: LANGUAGES.es }))[0]).toBe(
			'La respuesta está mal',
		);
	});

	it('opens nothing for another question’s reasons', () => {
		expect(reasonsOf(draw(reportingOf({ open: 2 })))).toEqual([]);
	});

	it('gives one who watches no flag, and no reasons', () => {
		const html = draw(reportingOf({ open: 3 }), { seated: false });
		expect(html).toContain('Next question');
		expect(flagOf(html)).toBeUndefined();
		expect(reasonsOf(html)).toEqual([]);
	});

	it('fills the flag once the room took the report, spent but still reachable', () => {
		const open = flagOf(draw(reportingOf()));
		const taken = flagOf(draw(reportingOf({ taken: [1, 3] })));
		expect(taken).toContain('aria-disabled="true"');
		expect(taken).not.toContain(' disabled');
		const icon = (html: string): string | undefined => /<path d="([^"]*)"/.exec(html)?.[1];
		expect(icon(draw(reportingOf({ taken: [3] })))).not.toBe(icon(draw(reportingOf())));
		expect(open).toContain('aria-disabled="false"');
	});

	it('is spent while a report is on its way or the room opens again, yet closes if open', () => {
		expect(flagOf(draw(reportingOf({ busy: true })))).toContain('aria-disabled="true"');
		expect(flagOf(draw(reportingOf({ busy: true, open: 3 })))).toContain('aria-disabled="false"');
	});
});
