// Audits the page as it shows now with axe-core, against WCAG 2.0, 2.1 and 2.2 at levels A and AA.
// axe-core goes into the page through the browser's debugging protocol, which the page's CSP
// doesn't govern: the app itself never loads it.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import type { Page } from 'playwright-core';
import type { Finding, Impact } from './verdict.ts';

/** axe-core's tags for the WCAG levels the app aims at: 2.2 has no level A rule of its own. */
export const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const;

// axe-core's script, as it runs in a page, read once.
const AXE_SOURCE = readFileSync(
	createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
	'utf8',
);

/** A result of axe-core's, as far as the check reads it. */
interface AxeResult {
	readonly id: string;
	readonly impact?: Impact | null;
	readonly help: string;
	readonly nodes: readonly { readonly target: readonly (string | readonly string[])[] }[];
}

// What the page's globals hold once axe-core is in. The tools are typed without the DOM, and these
// functions run in the page.
interface PageGlobals {
	readonly document: unknown;
	readonly axe?: {
		run(
			context: unknown,
			options: object,
		): Promise<{ violations: AxeResult[]; incomplete: AxeResult[] }>;
	};
}

/** The rules the page breaks as it shows now, and the checks axe-core couldn't decide. */
export async function audit(page: Page): Promise<{ violations: Finding[]; incomplete: Finding[] }> {
	const loaded = await page.evaluate(
		() => (globalThis as unknown as PageGlobals).axe !== undefined,
	);
	if (!loaded) await page.evaluate(AXE_SOURCE);
	const results = await page.evaluate(
		(tags) =>
			(globalThis as unknown as PageGlobals).axe!.run(
				(globalThis as unknown as PageGlobals).document,
				{
					runOnly: { type: 'tag', values: tags },
					// Only what the report lists: what passes or doesn't apply isn't kept.
					resultTypes: ['violations', 'incomplete'],
				},
			),
		[...WCAG_TAGS],
	);
	return {
		violations: results.violations.map(findingOf),
		incomplete: results.incomplete.map(findingOf),
	};
}

function findingOf(result: AxeResult): Finding {
	return {
		rule: result.id,
		impact: result.impact ?? null,
		help: result.help,
		// A target inside a shadow root is a list of selectors, from the page down.
		targets: result.nodes.map(({ target }) =>
			target.map((part) => (typeof part === 'string' ? part : part.join(' >> '))).join(' >> '),
		),
	};
}
