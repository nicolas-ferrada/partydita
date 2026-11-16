// Trivia's options under its lobby's "More settings" drawn to HTML from the options the room holds:
// the time to answer, the scoring and the double last question, each showing what the room holds,
// since the categories and the questions are the lobby's chips.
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
		},
	}).body.replace(/<!--.*?-->/g, '');

/** The choices of a row of segments, by its label, each as it reads, with the pressed one marked. */
function segmentsOf(html: string, label: string): string[] {
	const row = new RegExp(`aria-label="${label}">([\\s\\S]*?)</div>`).exec(html)?.[1] ?? '';
	return [...row.matchAll(/aria-pressed="(true|false)"[^>]*>([^<]*)</g)].map(
		([, pressed, name = '']) => `${name.trim()}${pressed === 'true' ? ' *' : ''}`,
	);
}

describe('Trivia’s options under "More settings"', () => {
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

	it('hold nothing the lobby’s chips set', () => {
		const html = draw();
		expect(html).not.toContain(en['option.questions']);
		expect(html).not.toContain(en['option.categories']);
		expect(html).not.toContain(en['category.history']);
	});

	it('name each option in the player’s language', () => {
		const html = draw({}, es);
		for (const key of ['option.answerSec', 'option.scoring', 'option.doubleLast'] as const) {
			expect(html, key).toContain(es[key]);
		}
	});
});
