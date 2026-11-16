// 21's options under its lobby's "More settings" drawn to HTML from the options the room holds: the
// double last hand alone, showing what the room holds, since the hands and the time to decide are
// the lobby's chips.
import type { TwentyOneOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Advanced from './Advanced.svelte';

/** 21's options as the room holds them at the normal pace, defaults filled in. */
const HELD: TwentyOneOptions = { hands: 10, decideSec: 20, doubleLast: true };

/** The options' HTML, without the markers Svelte leaves for hydration. */
const draw = (
	options: Partial<TwentyOneOptions> = {},
	texts: Readonly<Record<keyof typeof en, string>> = en,
): string =>
	render(Advanced, {
		props: { t: translatorOf(texts), options: { ...HELD, ...options }, onchange() {} },
	}).body.replace(/<!--.*?-->/g, '');

describe('21’s options under "More settings"', () => {
	it('turn the double last hand on and off as the room holds it', () => {
		expect(draw()).toMatch(/role="switch" aria-checked="true"/);
		expect(draw({ doubleLast: false })).toMatch(/role="switch" aria-checked="false"/);
		expect(draw()).toContain(en['option.doubleLast']);
	});

	it('hold nothing the lobby’s chips set', () => {
		const html = draw();
		expect(html).not.toContain(en['option.hands']);
		expect(html).not.toContain(en['option.decideSec']);
		expect(html).not.toContain('aria-pressed');
	});

	it('name the double last hand in the player’s language', () => {
		expect(draw({}, es)).toContain(es['option.doubleLast']);
	});
});
