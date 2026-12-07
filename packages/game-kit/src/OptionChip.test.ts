// A lobby's options as chips, drawn to HTML: for the host, each chip a button with its name and what
// the room holds, its choices closed until it's pressed; for everyone else, the same words with
// nothing to press; and the pace's and the language's chips, which every game's lobby draws. How a
// chip's choices open takes a browser's, as the accessibility check plays it.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ICONS } from './icons';
import LocaleChip from './LocaleChip.svelte';
import OptionChip from './OptionChip.svelte';
import OptionChips from './OptionChips.svelte';
import PaceChip from './PaceChip.svelte';

const kit = translator('en');

const draw = (component: unknown, props: Record<string, unknown>): string =>
	render(component as Component<Record<string, unknown>>, { props })
		.body.replace(/<!--.*?-->/gs, '')
		.replace(/>\s+</g, '><');

/** A chip's words, as they read: its name, then what the room holds. */
const words = (html: string): string =>
	html
		.replace(/<svg.*?<\/svg>/gs, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

const ROUNDS = { icon: ICONS.timer, label: 'Rounds', value: '3', choices: [1, 3, 5], current: 3 };

describe('OptionChip', () => {
	it('gives the host a button with its name and what the room holds, its choices closed', () => {
		const html = draw(OptionChip, { ...ROUNDS, onpick() {} });
		expect(html).toMatch(/^<div class="option[^"]*"><button type="button" class="chip[^"]*"/);
		expect(html).toContain('aria-expanded="false"');
		expect(words(html)).toBe('Rounds 3');
		expect(html).not.toMatch(/class="choices/);
	});

	it('opens a panel of the game’s own for the host, where it gives one', () => {
		const panel = createRawSnippet(() => ({ render: () => '<p>Its own</p>' }));
		const html = draw(OptionChip, { ...ROUNDS, choices: [], panel });
		expect(html).toMatch(/<button type="button" class="chip/);
		expect(html).not.toContain('Its own');
	});

	it('gives everyone else the same words with nothing to press', () => {
		const html = draw(OptionChip, ROUNDS);
		expect(html).toMatch(/^<div class="option[^"]*"><div class="chip still[^"]*">/);
		expect(html).not.toContain('<button');
		expect(words(html)).toBe('Rounds 3');
	});

	it('lays out in a row of chips that shares which one is open', () => {
		const children = createRawSnippet(() => ({ render: () => '<span>chips</span>' }));
		expect(draw(OptionChips, { children })).toMatch(
			/^<div class="chips[^"]*"><span>chips<\/span><\/div>$/,
		);
	});
});

describe('PaceChip', () => {
	const minutes = { quick: 5, normal: 8, long: 14 };

	it('says the pace the room holds with about how long it plays, or "Custom"', () => {
		expect(words(draw(PaceChip, { kit, minutes, current: 'quick', onpick() {} }))).toBe(
			'Pace Quick · ~5 min',
		);
		expect(words(draw(PaceChip, { kit, minutes, current: null }))).toBe('Pace Custom');
	});

	it('says nothing of a pace before the room holds the game', () => {
		expect(words(draw(PaceChip, { kit, minutes, current: undefined }))).toBe('Pace');
	});
});

describe('LocaleChip', () => {
	it('names the language the room holds in itself', () => {
		const lobby = { contentLocale: 'es', contentLocales: ['es', 'en'] };
		const html = draw(LocaleChip, { kit, lobby, onpick() {} });
		expect(words(html)).toBe('Game language Español');
		expect(html).toMatch(/<span class="value[^"]*" lang="es">Español<\/span>/);
		expect(html).toContain('<button');
	});

	it('gives the host nothing to press where the room’s language never changes', () => {
		const lobby = { contentLocale: 'en', contentLocales: ['es', 'en'], localeFixed: true };
		const html = draw(LocaleChip, { kit, lobby, onpick() {} });
		expect(html).not.toContain('<button');
		expect(words(html)).toBe('Game language English');
	});

	it('names Portuguese in itself, as Brazil’s, where the room holds it', () => {
		const lobby = { contentLocale: 'pt', contentLocales: ['es', 'en', 'pt'] };
		const html = draw(LocaleChip, { kit, lobby, onpick() {} });
		expect(words(html)).toBe('Game language Português');
		expect(html).toMatch(/<span class="value[^"]*" lang="pt-BR">Português<\/span>/);
	});
});
