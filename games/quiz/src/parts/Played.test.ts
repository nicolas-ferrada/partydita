// The game's questions drawn to HTML, as the production client lists them on its podium: each in
// order with its category's icon, its number and words, its right answer, and its report for those
// with a seat, thanked once the room took it.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { categoryIcon } from '../categories';
import { playOf, reportingOf, translatorOf } from '../fixtures';
import type { Reporting } from '../report';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Played from './Played.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

const HISTORY = [
	{
		cat: 'geography',
		catName: 'Geography',
		text: 'What is the capital of Australia?',
		options: ['Sydney', 'Canberra', 'Perth', 'Melbourne'],
		correct: 1,
	},
	{
		cat: 'cooking',
		catName: 'Cooking',
		text: 'Which spice is the most expensive by weight?',
		options: ['Saffron', 'Vanilla', 'Cardamom', 'Pepper'],
		correct: 0,
	},
];

const draw = (
	reporting: Reporting = reportingOf(),
	{ seated = true, texts = t }: { seated?: boolean; texts?: typeof t } = {},
): string =>
	render(Played, {
		props: { history: HISTORY, play: playOf(texts), reporting, seated },
	}).body.replace(/<!--.*?-->/g, '');

/** Each question's entry, its markup. */
const entriesOf = (html: string): string[] =>
	[...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>\s*(?=<li|<\/ol>)/g)].map(([, entry]) => entry ?? '');

const said = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('the game’s questions', () => {
	it('lists each in order, numbered, with its right answer', () => {
		const entries = entriesOf(draw());
		expect(entries).toHaveLength(2);
		expect(said(entries[0] ?? '')).toBe('1. What is the capital of Australia? Canberra');
		expect(said(entries[1] ?? '')).toBe('2. Which spice is the most expensive by weight? Saffron');
	});

	it('shows each one’s category by its icon, the neutral one for a category this app doesn’t know', () => {
		const entries = entriesOf(draw());
		expect(entries[0]).toContain(`d="${categoryIcon('geography').d}"`);
		expect(entries[1]).toContain(`d="${categoryIcon('cooking').d}"`);
	});

	it('gives each a flag for those with a seat, and none to one who watches', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const entries = entriesOf(draw(reportingOf(), { texts }));
			for (const entry of entries) {
				expect(entry, language).toContain(`aria-label="${texts('report.title')}"`);
			}
		}
		expect(draw(reportingOf(), { seated: false })).not.toContain('class="flag');
	});

	it('opens the reasons under the question pressed alone', () => {
		const entries = entriesOf(draw(reportingOf({ open: 1 })));
		expect(entries[0]).not.toContain('class="reasons');
		expect(entries[1]).toContain('class="reasons');
	});

	it('thanks a question the room took the report of, under its answer, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const entries = entriesOf(draw(reportingOf({ taken: [1] }), { texts }));
			expect(entries[0], language).not.toContain(texts('report.thanks'));
			expect(entries[1], language).toContain(`>${texts('report.thanks')}</p>`);
		}
	});
});
