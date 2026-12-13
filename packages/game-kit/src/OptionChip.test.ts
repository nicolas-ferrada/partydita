// A lobby's options as chips, drawn to HTML: for the host, each chip a button with its name and what
// the room holds, its choices closed until it's pressed; for everyone else, the same words with
// nothing to press; and the pace's and the language's chips, which every game's lobby draws. What
// an open chip shows is drawn from a row that holds it open; how a press opens it takes a browser's,
// as the accessibility check plays it.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ICONS } from './icons';
import LocaleChip from './LocaleChip.svelte';
import OptionChip from './OptionChip.svelte';
import { OPEN_CHIP } from './optionChips';
import OptionChips from './OptionChips.svelte';
import PaceChip from './PaceChip.svelte';

const kit = translator('en');

const draw = (component: unknown, props: Record<string, unknown>): string =>
	render(component as Component<Record<string, unknown>>, { props })
		.body.replace(/<!--.*?-->/gs, '')
		.replace(/>\s+</g, '><');

/**
 * The chip drawn as a row that holds it open draws it: its id is read off a first drawing, which a
 * second one gives it again.
 */
const drawOpen = (component: unknown, props: Record<string, unknown>): string => {
	const id = /aria-controls="([^"]+)-choices"/.exec(draw(component, props))?.[1];
	return render(component as Component<Record<string, unknown>>, {
		props,
		context: new Map([[OPEN_CHIP, { open: id }]]),
	})
		.body.replace(/<!--.*?-->/gs, '')
		.replace(/>\s+</g, '><');
};

/** The chip itself, its tag and what it holds, without what it opens. */
const chipOf = (html: string): string =>
	/<(button|div)[^>]*class="chip\b.*?<\/\1>/s.exec(html)?.[0] ?? '';

/** The words that say why a public room's language never changes. */
const WHY = 'Public rooms keep their language.';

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

	it('gives the host a lock where the room’s language never changes, and why as it’s pressed', () => {
		const lobby = { contentLocale: 'en', contentLocales: ['es', 'en'], localeFixed: true };
		const closed = draw(LocaleChip, { kit, lobby, onpick() {} });
		const chip = chipOf(closed);
		expect(chip).toMatch(/^<button[^>]*aria-expanded="false"[^>]*aria-disabled="true"/);
		expect(chip).toContain(ICONS.lock.d);
		expect(words(chip)).toBe('Game language English');
		// Why, there unseen as the chip's description until it's pressed.
		const why = /aria-describedby="([^"]+)"/.exec(chip)?.[1];
		expect(why).toMatch(/-choices$/);
		expect(closed).toContain(`<p id="${why}" class="choices why svelte-`);
		expect(closed).toMatch(/<p [^>]*hidden="">Public rooms keep their language\.<\/p>/);

		const open = drawOpen(LocaleChip, { kit, lobby, onpick() {} });
		expect(chipOf(open)).toContain('aria-expanded="true"');
		expect(open).toMatch(
			/<p id="[^"]+-choices" class="[^"]*">Public rooms keep their language\.<\/p>/,
		);
		// No language to pick, so nothing asks the room for one.
		expect(open).not.toMatch(/class="choice\b/);
		expect(open).not.toContain('aria-pressed');
	});

	it('gives the host the languages to pick, and no lock, where the room may change it', () => {
		const lobby = { contentLocale: 'en', contentLocales: ['es', 'en'] };
		const closed = draw(LocaleChip, { kit, lobby, onpick() {} });
		expect(chipOf(closed)).toMatch(/^<button[^>]*aria-expanded="false"/);
		expect(closed).not.toContain(ICONS.lock.d);
		expect(closed).not.toContain('aria-disabled');
		expect(closed).not.toContain(WHY);

		const open = drawOpen(LocaleChip, { kit, lobby, onpick() {} });
		expect(open.match(/<button[^>]*class="choice\b[^"]*"[^>]*aria-pressed/g)).toHaveLength(2);
		expect(open).not.toContain(WHY);
	});

	it('gives everyone else the language to read, with no lock, in a public room too', () => {
		for (const localeFixed of [undefined, true]) {
			const lobby = { contentLocale: 'en', contentLocales: ['es', 'en'], localeFixed };
			const html = draw(LocaleChip, { kit, lobby });
			expect(html).not.toContain('<button');
			expect(html).not.toContain(ICONS.lock.d);
			expect(html).not.toContain(WHY);
			expect(words(html)).toBe('Game language English');
		}
	});

	it('gives anyone in a public room a way to a room in each other language, where the app offers it', () => {
		const went: string[] = [];
		const lobby = {
			contentLocale: 'en',
			contentLocales: ['es', 'en', 'pt'],
			localeFixed: true,
			goToLocale: (locale: string) => went.push(locale),
		};
		// Seated or watching alike: moving takes nobody else anywhere.
		for (const onpick of [() => {}, undefined]) {
			const closed = draw(LocaleChip, { kit, lobby, onpick });
			const chip = chipOf(closed);
			// The lock, but nothing unavailable: the press opens the ways.
			expect(chip).toMatch(/^<button[^>]*aria-expanded="false"/);
			expect(chip).toContain(ICONS.lock.d);
			expect(chip).not.toContain('aria-disabled');
			// Why, as the chip's description, there unseen with the ways until it's pressed.
			const why = /aria-describedby="([^"]+)"/.exec(chip)?.[1];
			expect(why).toMatch(/-why$/);
			expect(closed).toContain(`<p id="${why}" class="why svelte-`);
			expect(closed).toMatch(/<div id="[^"]+-choices" class="choices ways[^"]*"[^>]*hidden=""/);

			const open = drawOpen(LocaleChip, { kit, lobby, onpick });
			expect(open).not.toMatch(/class="choices ways[^"]*"[^>]*hidden/);
			expect(open).toContain(WHY);
			// Each language's own words, in its language, and never the room's.
			expect(open).toContain('lang="es">Ir a una sala en español</button>');
			expect(open).toContain('lang="pt-BR">Ir para uma sala em português</button>');
			expect(open).not.toContain('Go to a room in English');
			// Ways, not the room's choices: nothing is pressed.
			expect(open).not.toContain('aria-pressed');
		}
		expect(went).toEqual([]);
	});

	it('says why a way went nowhere over the ways, which go again, while they show', () => {
		const ways = [{ label: 'Ir a una sala en español', lang: 'es', go() {} }];
		const props = { ...ROUNDS, locked: WHY, ways, failure: 'The servers are full right now.' };
		const open = drawOpen(OptionChip, props);
		expect(open).toMatch(
			new RegExp(
				`${WHY}</p><p class="why failure[^"]*" role="alert">The servers are full right now.</p>` +
					'<button type="button" class="choice[^"]*" lang="es">Ir a una sala en español</button>',
			),
		);
		// Said as it shows, never hidden with the ways.
		expect(draw(OptionChip, props)).not.toContain('role="alert"');
		expect(drawOpen(OptionChip, { ...props, failure: undefined })).not.toContain('role="alert"');
	});

	it('gives no way elsewhere where the room may change its language', () => {
		const lobby = { contentLocale: 'en', contentLocales: ['es', 'en'], goToLocale() {} };
		const open = drawOpen(LocaleChip, { kit, lobby, onpick() {} });
		expect(open).not.toContain('Ir a una sala');
		expect(open).not.toContain(ICONS.lock.d);
		expect(open.match(/<button[^>]*class="choice\b[^"]*"[^>]*aria-pressed/g)).toHaveLength(2);
	});

	it('names Portuguese in itself, as Brazil’s, where the room holds it', () => {
		const lobby = { contentLocale: 'pt', contentLocales: ['es', 'en', 'pt'] };
		const html = draw(LocaleChip, { kit, lobby, onpick() {} });
		expect(words(html)).toBe('Game language Português');
		expect(html).toMatch(/<span class="value[^"]*" lang="pt-BR">Português<\/span>/);
	});
});
