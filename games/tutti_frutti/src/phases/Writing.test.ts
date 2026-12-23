// The writing drawn to HTML as the production client lays it out, in English and Spanish: the
// round's letter alone until typing opens, then a field for each category, marked as the letter
// check tells it, locked as someone calls STOP! under the banner that says who; and for one who
// watches, only that they'll play from the next round.
import { ICONS as KIT_ICONS, type GameSnapshot } from '@partydita/game-kit';
import { TUTTI_FRUTTI_ANSWER_MAX } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	contextOf,
	INPUT_OPENS_AT,
	PRIVATE,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { ICONS } from '../icons';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };
type Language = keyof typeof LANGUAGES;

/** The screen's HTML in `language`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: Language = 'en'): string =>
	render(Game, { props: { context: contextOf(room, LANGUAGES[language]) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

const escaped = (text: string): string =>
	text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const count = (html: string, text: string): number => html.split(text).length - 1;

/** The sheet's part of the screen's HTML, under the header. */
const sheetOf = (html: string): string => html.slice(html.indexOf('<ol class="sheet'));

/** How many of the sheet's fields can't be typed in. */
const lockedIn = (html: string): number => [...html.matchAll(/<input[^>]* disabled/g)].length;

/** The fixtures' round 2, playing the letter A, with Beto's answers saved. */
const roundOfA = (answers: Readonly<Record<string, string>>, phase = 'writing') =>
	snapshotOf(phase, {
		view: { ...VIEWS[phase as 'writing'], letter: 'A' },
		own: PRIVATE.answers(2, answers),
	});

describe('Writing', () => {
	it('shows the round’s letter alone until typing opens, in each language', () => {
		const view = { ...VIEWS.writing, inputOpensAt: INPUT_OPENS_AT + 30_000 };
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(snapshotOf('writing', { view }), language as Language);
			expect(html, language).toContain(`>${t('writing.letterIs')}</p>`);
			expect(html, language).toContain('class="letter svelte-');
			expect(html, language).toMatch(/class="letter[^"]*">M</);
			expect(html, language).not.toContain('<input');
		}
	});

	it('draws a field for each category, in their order, with the letter as its hint', () => {
		const html = sheetOf(draw(snapshotOf('writing')));
		const labels = [...html.matchAll(/<span class="label[^"]*">([^<]*)</g)].map(([, name]) => name);
		expect(labels).toEqual(['Animal', 'Color', 'Country', 'Famous person', 'A Simpsons character']);
		expect(count(html, 'placeholder="M…"')).toBe(5);
		expect(count(html, `maxlength="${TUTTI_FRUTTI_ANSWER_MAX}"`)).toBe(5);
		expect(count(html, 'autocorrect="off"')).toBe(5);
		expect(count(html, 'spellcheck="false"')).toBe(5);
		expect(count(html, 'autocapitalize="sentences"')).toBe(5);
		expect(count(html, 'enterkeyhint="next"')).toBe(4);
		expect(count(html, 'enterkeyhint="done"')).toBe(1);
		expect(lockedIn(html)).toBe(0);
		expect(html).toContain('real or fictional');
	});

	it('tells a player’s own category by a person before its words', () => {
		const html = draw(snapshotOf('writing'));
		expect(count(html, ICONS.person.d)).toBe(1);
	});

	it('marks each answer as the letter check tells it, in each language', () => {
		const answers = { animal: 'Ant', color: 'an Orange', country: 'Peru', famous: 'A' };
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(roundOfA(answers), language as Language);
			// Right, and right through its article.
			expect(count(html, KIT_ICONS.checkCircle.d), language).toBe(2);
			expect(count(html, escaped(t('writing.article', { letter: 'A' }))), language).toBe(1);
			expect(count(html, escaped(t('writing.wrong', { letter: 'A' }))), language).toBe(1);
			expect(count(html, 'aria-invalid="true"'), language).toBe(1);
			// One letter isn't an answer yet: the category's own hint stays.
			expect(html, language).toContain('real or fictional');
		}
	});

	it('marks a word the server didn’t let through, which doesn’t count toward STOP!, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const of = (blocked: Readonly<Record<string, string>>): string =>
				draw(snapshotOf('writing', { own: PRIVATE.blocked(blocked) }), language as Language);
			// The animal's field holds the fixtures' "Moose": the one refused.
			const marked = of({ animal: 'Moose' });
			expect(count(marked, escaped(t('writing.blocked'))), language).toBe(1);
			expect(count(marked, 'aria-invalid="true"'), language).toBe(1);
			expect(count(marked, KIT_ICONS.checkCircle.d), language).toBe(0);
			// It holds another one by now, or, as after a reload, the refused one's field holds nothing.
			for (const blocked of [{ animal: 'Mean word' }, { color: 'Mean word' }]) {
				const html = of(blocked);
				expect(html, language).not.toContain(escaped(t('writing.blocked')));
				expect(count(html, KIT_ICONS.checkCircle.d), language).toBe(1);
			}
		}
	});

	it('locks the sheet as someone calls STOP!, saying who, and that the answers are going', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(
				snapshotOf('closing', { own: PRIVATE.answers(2, { animal: 'Moose' }) }),
				language as Language,
			);
			expect(lockedIn(html), language).toBe(5);
			expect(html, language).toContain(escaped(t('closing.bastaBy', { name: 'Beto' })));
			expect(html, language).toContain(escaped(t('closing.sending')));
		}
	});

	it('tells one who watches they’ll play from the next round, with no sheet', () => {
		for (const phase of ['writing', 'closing'] as const) {
			const html = draw(snapshotOf(phase, { you: ZOE }));
			expect(html, phase).toContain(escaped(LANGUAGES.en('watching')));
			expect(html, phase).not.toContain('<input');
			expect(html, phase).not.toContain(escaped(LANGUAGES.en('closing.sending')));
		}
	});
});
