// STOP!'s bar drawn to HTML, in English and Spanish: how many categories are filled, and what the
// button says, pressed only once STOP! may be called.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { BastaSay } from '../fields';
import { playOf, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import BastaBar from './BastaBar.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };

const note = createRawSnippet(() => ({ render: () => '<p class="said">said</p>' }));

const draw = (
	t: (typeof LANGUAGES)['en'],
	say: BastaSay,
	{ filled = 3, disabled = false } = {},
): string =>
	render(BastaBar, {
		props: { filled, total: 5, say, disabled, play: playOf(t), onbasta() {}, note },
	}).body.replace(/<!--.*?-->/g, '');

const pressable = (html: string): boolean => !/<button[^>]* disabled/.test(html);

describe('BastaBar', () => {
	it('counts the categories filled, and calls STOP! once it may be called', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(t, { kind: 'ready' }, { filled: 5 });
			expect(html, language).toContain(`>${t('writing.filled', { filled: 5, total: 5 })}<`);
			expect(html, language).toContain(t('writing.basta'));
			expect(pressable(html), language).toBe(true);
		}
		expect(draw(LANGUAGES.es, { kind: 'ready' })).toContain('¡BASTA!');
	});

	it('says how many are left to fill, one or more, and can’t be pressed meanwhile', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const one = draw(t, { kind: 'left', count: 1 });
			expect(one, language).toContain(t('writing.leftOne'));
			expect(pressable(one), language).toBe(false);
			const three = draw(t, { kind: 'left', count: 3 });
			expect(three, language).toContain(t('writing.leftMany', { count: 3 }));
			expect(pressable(three), language).toBe(false);
		}
		expect(draw(LANGUAGES.es, { kind: 'left', count: 1 })).toContain('Te falta 1');
	});

	it('says the clock ends the round where nobody may call STOP!', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(t, { kind: 'off' }, { filled: 5 });
			expect(html, language).toContain(t('writing.off'));
			expect(pressable(html), language).toBe(false);
		}
	});

	it('can’t be pressed while the room opens again or STOP! is on its way, and says what the room said', () => {
		const html = draw(LANGUAGES.en, { kind: 'ready' }, { filled: 5, disabled: true });
		expect(pressable(html)).toBe(false);
		expect(html).toContain('<p class="said">said</p>');
	});
});
