// A question of the Daily Trivia drawn to HTML: while it's read, its place, its category and text on
// its card, and "Get ready…" in its options' place, which holds the very tiles that open, unseen and
// out of reach, and no timer; once open, the four options in the server's order, each with its
// place's letter and color, a button, and the time to answer; once picked, the pick ringed and the
// rest dimmed, still buttons, with "Answer sent"; once the time ran out, all dimmed.
import { translator, type Locale } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { DailyAsking } from './dailyPlay';
import DailyQuestion from './DailyQuestion.svelte';
import { question } from './fixtures';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });
const es = translator('es');

const NOW = 50_000;

function draw(asking: Partial<DailyAsking>, locale: Locale = 'en'): string {
	return render(DailyQuestion, {
		props: {
			i18n: i18nIn(locale),
			asking: {
				kind: 'question',
				question: question(1),
				open: false,
				closesAt: NOW + 20_000,
				picked: null,
				closed: false,
				...asking,
			},
			clock: { now: () => NOW },
			restore: () => {},
			onPick: () => true,
		},
	}).body.replace(/<!--.*?-->/g, '');
}

const tiles = (html: string) => [...html.matchAll(/<button type="button" class="tile[^>]*>/g)];

// The options' place while the question's read: kept unseen and out of reach, "Get ready…" right
// after it.
const KEPT = /<ul class="options unseen\b[^"]*" inert="">([\s\S]*?)<\/ul>\s*(?=<p class="ready\b)/;

/** What the options' place holds while it's kept, unseen and out of reach, or null where it isn't. */
const keptOf = (html: string): string | null => KEPT.exec(html)?.[1] ?? null;

/** What shows: the question without what its options' place keeps unseen. */
const shownOf = (html: string): string => html.replace(KEPT, '');

/** Each tile, whole, as it's drawn. */
const tagsOf = (html: string): string[] => tiles(html).map(([tile]) => tile);

describe('DailyQuestion', () => {
	it('is read alone first: its place, its category and text, "Get ready…", no options shown, no timer', () => {
		const html = draw({ open: false });
		expect(html).toContain('>Question 2 of 5<');
		expect(html).toMatch(/class="card[^>]*>.*Category 2.*Question text 2\?/);
		expect(html).toContain('Get ready…');
		expect(tiles(shownOf(html))).toHaveLength(0);
		expect(html).not.toContain('role="timer"');
	});

	it('keeps its options’ place while it’s read, with the very tiles that open, unseen and out of reach, so that nothing moves as they open', () => {
		const short = question(1);
		const long = {
			...short,
			question: {
				...short.question,
				options: short.question.options.map((option) => `${option} `.repeat(30).trim()),
			},
		};
		for (const locale of ['en', 'es'] as const) {
			for (const [name, asked] of Object.entries({ short, long })) {
				const reading = draw({ question: asked, open: false }, locale);
				const open = draw({ question: asked, open: true }, locale);
				const kept = keptOf(reading) ?? '';
				expect(tagsOf(kept), `${locale} ${name}`).toHaveLength(4);
				expect(tagsOf(kept), `${locale} ${name}`).toEqual(tagsOf(open));
				expect(kept, `${locale} ${name}`).toContain(asked.question.options[3]);
				expect(keptOf(open), `${locale} ${name}`).toBeNull();
			}
		}
	});

	it('then shows the four options in the server’s order, each with its place, and the time to answer', () => {
		const html = draw({ open: true });
		expect(html).not.toContain('Get ready…');
		const shown = tiles(html).map(([tile]) => [
			/aria-label="([^"]+)"/.exec(tile)?.[1],
			/data-place="(\d)"/.exec(tile)?.[1],
			/aria-disabled="(\w+)"/.exec(tile)?.[1],
		]);
		expect(shown).toEqual([
			['Option A: A2', '0', 'false'],
			['Option B: B2', '1', 'false'],
			['Option C: C2', '2', 'false'],
			['Option D: D2', '3', 'false'],
		]);
		expect(html).toMatch(/role="timer" aria-label="20 seconds left"/);
		expect(html).not.toContain('Answer sent');
	});

	it('rings the pick and dims the rest, still buttons, with "Answer sent"', () => {
		const html = draw({ open: true, picked: 2, closed: true });
		const pressed = tiles(html).map(([tile]) => /aria-pressed="(\w+)"/.exec(tile)?.[1]);
		expect(pressed).toEqual(['false', 'false', 'true', 'false']);
		expect(tiles(html).every(([tile]) => tile.includes('aria-disabled="true"'))).toBe(true);
		expect(html).toContain('Answer sent');
	});

	it('dims every option once the time ran out, with nothing sent to say', () => {
		const html = draw({ open: true, picked: null, closed: true });
		expect(tiles(html)).toHaveLength(4);
		expect(tiles(html).every(([tile]) => tile.includes('aria-pressed="false"'))).toBe(true);
		expect(tiles(html).every(([tile]) => tile.includes('aria-disabled="true"'))).toBe(true);
		expect(html).not.toContain('Answer sent');
	});

	it('draws beside it, for a computer, a mark for each of the day’s questions, their line and the streak', () => {
		const html = render(DailyQuestion, {
			props: {
				i18n: i18nIn('en'),
				asking: {
					kind: 'question',
					question: question(1),
					open: true,
					closesAt: NOW + 20_000,
					picked: null,
					closed: false,
				},
				clock: { now: () => NOW },
				streak: '🔥 Streak: 3 days',
				restore: () => {},
				onPick: () => true,
			},
		}).body.replace(/<!--.*?-->/g, '');
		const marks = /<div class="marks[^"]*" aria-hidden="true">(.*?)<\/div>/s.exec(html)?.[1] ?? '';
		expect([...marks.matchAll(/class="(\w+)/g)].map(([, look]) => look)).toEqual([
			'closed',
			'now',
			'toPlay',
			'toPlay',
			'toPlay',
		]);
		expect(html).toContain('5 questions, the same for everyone, once a day.');
		expect(html).toContain('🔥 Streak: 3 days');
	});

	it('draws no streak without one', () => {
		expect(draw({ open: true })).not.toContain('class="streak');
	});

	it('says it in Spanish', () => {
		expect(draw({ open: false }, 'es')).toContain(es('daily.getReady'));
		expect(draw({ open: false }, 'es')).toContain(
			`>${es('daily.question', { index: 2, total: 5 })}<`,
		);
		expect(draw({ open: true, picked: 0, closed: true }, 'es')).toContain(es('daily.sent'));
	});
});
