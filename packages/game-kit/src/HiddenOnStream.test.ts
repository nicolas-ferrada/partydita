// "Hidden on stream", drawn to HTML in English and Spanish: full size in a panel, as wherever a game
// would have drawn a card of the player's private view, and compact, alone in a row's place.
import { LOCALES, translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import HiddenOnStream from './HiddenOnStream.svelte';
import { ICONS } from './icons';

/** `HiddenOnStream` in `locale`, without the markers Svelte leaves for hydration. */
const draw = (locale: (typeof LOCALES)[number], compact?: boolean): string =>
	render(HiddenOnStream, {
		props: { kit: translator(locale), ...(compact === undefined ? {} : { compact }) },
	}).body.replace(/<!--.*?-->/g, '');

/** The eye crossed out, at `size` pixels. */
const eye = (size: number): RegExp =>
	new RegExp(
		`<svg[^>]*width="${size}" height="${size}"[^>]*><path d="${ICONS.visibilityOff.d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`,
	);

/** What it says, its markup aside. */
const said = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('HiddenOnStream', () => {
	it.each(LOCALES)(
		'in %s, says it in full size, the eye before the words, in a panel',
		(locale) => {
			const html = draw(locale);
			expect(said(html)).toBe(translator(locale)('kit.hiddenOnStream'));
			expect(html).toMatch(eye(28));
			expect(html.search(eye(28))).toBeLessThan(
				html.indexOf(translator(locale)('kit.hiddenOnStream')),
			);
			expect(html).toMatch(/^<div class="panel[\s"]/);
			expect(html).toMatch(/class="hidden svelte-[\w-]+"/);
		},
	);

	it.each(LOCALES)('in %s, says it compact, in a row’s place, with no panel', (locale) => {
		const html = draw(locale, true);
		expect(said(html)).toBe(translator(locale)('kit.hiddenOnStream'));
		expect(html).toMatch(eye(18));
		expect(html).not.toMatch(eye(28));
		expect(html).not.toContain('class="panel');
		expect(html).toMatch(/class="hidden compact svelte-[\w-]+"/);
	});

	it('says it in each language’s own words', () => {
		const english = translator('en')('kit.hiddenOnStream');
		for (const locale of LOCALES.filter((each) => each !== 'en')) {
			expect(translator(locale)('kit.hiddenOnStream'), locale).not.toBe(english);
		}
	});
});
