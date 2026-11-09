// Trivia's advanced options drawn to HTML from the options the room holds, as the production
// client's form: the questions it offers, the categories as chips with their icons, the time to
// answer, the scoring and the double last question, each showing what the room holds.
import type { QuizOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Advanced from './Advanced.svelte';

/** Trivia's options as the room holds them at the normal pace, defaults filled in. */
const HELD: QuizOptions = {
	questions: 10,
	categories: [],
	answerSec: 20,
	speed: true,
	doubleLast: true,
};

/** The options' HTML, without the markers Svelte leaves for hydration. */
const draw = (
	options: Partial<QuizOptions> = {},
	texts: Readonly<Record<keyof typeof en, string>> = en,
): string =>
	render(Advanced, {
		props: {
			t: translatorOf(texts),
			kit,
			options: { ...HELD, ...options },
			onchange() {},
			oncategory() {},
		},
	}).body.replace(/<!--.*?-->/g, '');

const unescape = (text: string): string => text.replace(/&amp;/g, '&');

/** Each category's chip as it reads: its name, whether it's on, off for presses, and its icon. */
function chipsOf(html: string) {
	return [...html.matchAll(/<button([^>]*class="chip[^"]*"[^>]*)>([\s\S]*?)<\/button>/g)].map(
		([, attributes = '', inside = '']) => ({
			name: unescape(/<span class="name[^"]*">([^<]*)<\/span>/.exec(inside)?.[1] ?? ''),
			on: attributes.includes('aria-pressed="true"'),
			disabled: attributes.includes('disabled'),
			icon: /<path d="([^"]+)"/.test(inside),
		}),
	);
}

/** The choices of a row of segments, by its label, each as it reads, with the pressed one marked. */
function segmentsOf(html: string, label: string): string[] {
	const row = new RegExp(`aria-label="${label}">([\\s\\S]*?)</div>`).exec(html)?.[1] ?? '';
	return [...row.matchAll(/aria-pressed="(true|false)"[^>]*>([^<]*)</g)].map(
		([, pressed, name = '']) => `${name.trim()}${pressed === 'true' ? ' *' : ''}`,
	);
}

/** The categories' names in the bank's order, in `texts`' language. */
const NAMES = (texts: Readonly<Record<keyof typeof en, string>>) =>
	Object.entries(texts)
		.filter(([key]) => key.startsWith('category.'))
		.map(([, name]) => name);

describe('Trivia’s advanced options', () => {
	it('offer the questions the production client offers, the room’s pressed', () => {
		expect(segmentsOf(draw(), en['option.questions'])).toEqual(['5', '10 *', '15', '20']);
		// A number it doesn't offer, as a one-question round's, presses none.
		expect(segmentsOf(draw({ questions: 1 }), en['option.questions'])).toEqual([
			'5',
			'10',
			'15',
			'20',
		]);
	});

	it('show every category on, each with its icon, where the room holds none', () => {
		const chips = chipsOf(draw());
		expect(chips.map(({ name }) => name)).toEqual(NAMES(en));
		expect(chips.every(({ on, disabled, icon }) => on && !disabled && icon)).toBe(true);
	});

	it('name the categories in the player’s language', () => {
		expect(chipsOf(draw({}, es)).map(({ name }) => name)).toEqual(NAMES(es));
	});

	it('show on only the categories the room holds', () => {
		const chips = chipsOf(draw({ categories: ['history', 'latam'] }));
		expect(chips.filter(({ on }) => on).map(({ name }) => name)).toEqual([
			en['category.history'],
			en['category.latam'],
		]);
		expect(chips.some(({ disabled }) => disabled)).toBe(false);
	});

	it('never let the last category on go', () => {
		const chips = chipsOf(draw({ categories: ['history'] }));
		expect(chips.filter(({ disabled }) => disabled).map(({ name }) => name)).toEqual([
			en['category.history'],
		]);
	});

	it('offer the time to answer in seconds, the room’s pressed', () => {
		expect(segmentsOf(draw({ answerSec: 15 }), en['option.answerSec'])).toEqual([
			kit('kit.seconds', { seconds: 10 }),
			`${kit('kit.seconds', { seconds: 15 })} *`,
			kit('kit.seconds', { seconds: 20 }),
			kit('kit.seconds', { seconds: 30 }),
		]);
	});

	it('offer the scoring by right answers and speed, or right answers only', () => {
		expect(segmentsOf(draw(), en['option.scoring'])).toEqual([
			`${en['option.speed']} *`,
			en['option.rightOnly'],
		]);
		expect(segmentsOf(draw({ speed: false }), en['option.scoring'])).toEqual([
			en['option.speed'],
			`${en['option.rightOnly']} *`,
		]);
	});

	it('turn the double last question on and off as the room holds it', () => {
		expect(draw()).toMatch(/role="switch" aria-checked="true"/);
		expect(draw({ doubleLast: false })).toMatch(/role="switch" aria-checked="false"/);
		expect(draw()).toContain(en['option.doubleLast']);
	});
});
