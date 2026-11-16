// The Zapping's options under its lobby's "More settings" drawn to HTML from the options the room
// holds: whether the last round counts double, alone, showing what the room holds, since the rounds
// and the games that can come up are the lobby's chips.
import type { ShuffleOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Advanced from './Advanced.svelte';
import { FEWEST_GAMES } from './options';

/** The Zapping's options as the room holds them at the normal pace, defaults filled in. */
const HELD: ShuffleOptions = { stages: 5, games: [], doubleLast: true };

const LANGUAGES = { en, es } as const;

/** The options' HTML, without the markers Svelte leaves for hydration. */
const draw = (
	options: Partial<ShuffleOptions> = {},
	language: keyof typeof LANGUAGES = 'en',
): string =>
	render(Advanced, {
		props: {
			t: translatorOf(LANGUAGES[language]),
			options: { ...HELD, ...options },
			onchange() {},
		},
	}).body.replace(/<!--.*?-->/g, '');

/** Whether the switch is on, by its title. */
const switchOn = (html: string): boolean => /role="switch" aria-checked="true"/.test(html);

describe('the Zapping’s options under "More settings"', () => {
	it('turn the double last round on or off as the room holds it', () => {
		expect(draw()).toContain(en['option.doubleLast']);
		expect(switchOn(draw())).toBe(true);
		expect(switchOn(draw({ doubleLast: false }))).toBe(false);
		expect(draw({}, 'es')).toContain(es['option.doubleLast']);
	});

	it('hold nothing the lobby’s chips set', () => {
		const html = draw();
		expect(html).not.toContain(en['option.stages']);
		expect(html).not.toContain(translatorOf(en)('option.games', { min: FEWEST_GAMES }));
		expect(html).not.toContain('aria-pressed');
	});
});
