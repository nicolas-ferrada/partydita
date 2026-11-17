// "Your character" drawn to HTML, in English and Spanish, for a profile whose character wears pieces
// the player doesn't own: the coins under the name from the start; the two lock looks, a coin and the
// price where a piece is sold, a padlock alone where it's earned, in the pills and the swatches
// alike, with screen readers' words; and the foot, from every piece of the look the player doesn't
// own. Drawing it sends nothing.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { characterKey, type Character, type Shop } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ACCESSORY_NAMES } from './characterChoices';
import CharacterPicker from './CharacterPicker.svelte';

const SHOP: Shop = {
	coins: 250,
	items: [
		{ item: 'accessory:flower', price: 100, wearable: false },
		{ item: 'accessory:tophat', price: 400, wearable: false },
		{ item: 'accessory:crown', rank: 'gold', wearable: false },
		{ item: 'face:glasses', price: 150, wearable: false },
		{ item: 'neck:medal', event: 'night_winner', wearable: false },
		{ item: 'pattern:dots', price: 100, wearable: false },
		{ item: 'accent:gold', price: 120, wearable: false },
		{ item: 'body:teal', rank: 'silver', wearable: false },
	],
};

const i18nIn = (locale: Locale): I18n => ({ locale, t: translator(locale), setLocale() {} });

const textOf = (html: string): string =>
	html
		.replace(/<!--.*?-->/gs, '')
		.replace(/<[^>]*>/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();

const unsent = (): never => {
	throw new Error('drawing it sends nothing');
};

/** "Your character" drawn for a profile whose character is `character`, and what it shows. */
function drawn(locale: Locale, character: Character, shop: Shop | null = SHOP) {
	const html = render(CharacterPicker, {
		props: {
			i18n: i18nIn(locale),
			session: { send: unsent, replaceWith: unsent },
			user: { id: 'p-luna', name: 'Luna', character: characterKey(character) },
			threeD: false,
			shop: shop ?? undefined,
			onSaved: unsent,
			onBought: unsent,
			onStale: unsent,
			onTry: () => {},
			onMaintenance: unsent,
		},
	}).body;
	const between = (from: string, to: string): string =>
		html.slice(html.indexOf(from), to ? html.indexOf(to, html.indexOf(from)) : undefined);
	const foot = between('class="foot', '');
	return {
		html,
		about: textOf(between('class="about', '</div>')),
		pieces: [...foot.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, inner = '']) => textOf(inner)),
		buttons: [...foot.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(([, inner = '']) =>
			textOf(inner),
		),
		foot: textOf(foot),
	};
}

const bare: Character = { body: 'pink', accessory: 'none', accent: 'white' };

describe.each(LOCALES)('CharacterPicker in %s', (locale) => {
	const t = translator(locale);
	const coins = (count: number) => t('profile.coins', { count });

	it('shows the player’s coins under their name from the start', () => {
		expect(drawn(locale, bare).about).toContain(`Luna ${coins(250)}`);
		expect(drawn(locale, bare, null).about).not.toContain(coins(250));
	});

	it('marks a piece for sale with a coin and its price, and an earned one with a padlock alone', () => {
		const { html } = drawn(locale, bare);
		const pill = (name: 'flower' | 'crown'): string => {
			const start = html.indexOf(`>${t(ACCESSORY_NAMES[name])}`) + 1;
			return html.slice(start, html.indexOf('</label>', start));
		};
		// Its price for the eyes, and its words for screen readers.
		expect(textOf(pill('flower'))).toBe(`${t('character.accessory.flower')} 100 ${coins(100)}`);
		expect(pill('flower')).not.toContain('icon');
		// The padlock, and only screen readers' words: no rank's name for the eyes.
		expect(pill('crown')).toContain('class="icon');
		expect(textOf(pill('crown'))).toBe(
			`${t('character.accessory.crown')} ${t('account.itemRank', { rank: t('profile.rank.gold') })}`,
		);
		expect(pill('crown')).toMatch(/class="words[^"]*">/);
	});

	it('marks a swatch for sale with a coin and its price, and an earned one with a padlock alone', () => {
		const { html } = drawn(locale, bare);
		const swatch = (label: string): string => {
			const start = html.indexOf('>', html.indexOf(`aria-label="${label}"`)) + 1;
			return html.slice(start, html.indexOf('</label>', start));
		};
		const gold = swatch(`${t('character.color.gold')}, ${coins(120)}`);
		expect(gold).toContain('class="badge price');
		expect(textOf(gold)).toBe('120');
		const teal = swatch(
			`${t('character.color.teal')}, ${t('account.itemRank', { rank: t('profile.rank.silver') })}`,
		);
		expect(teal).toContain('class="icon');
		expect(textOf(teal)).toBe('');
	});

	it('saves a look that is all the player’s', () => {
		const { pieces, buttons } = drawn(locale, { ...bare, accessory: 'beanie' });
		expect(pieces).toEqual([]);
		expect(buttons).toEqual([t('account.save')]);
	});

	it('buys and wears two pieces the coins pay for: each with its price, and their total', () => {
		const { pieces, buttons } = drawn(locale, { ...bare, accessory: 'flower', pattern: 'dots' });
		expect(pieces).toEqual([
			`${t('character.accessory.flower')} 100 ${coins(100)}`,
			`${t('character.pattern.dots')} 100 ${coins(100)}`,
		]);
		expect(buttons).toEqual([t('account.buyAndWear', { count: 200 })]);
	});

	it('with too few coins, has no button, names each piece in the way and how many more coins it takes', () => {
		const { pieces, buttons, foot } = drawn(locale, {
			...bare,
			accessory: 'flower',
			face: 'glasses',
			pattern: 'dots',
		});
		expect(buttons).toEqual([]);
		expect(pieces).toHaveLength(3);
		expect(foot).toContain(t('account.coinsShort', { count: 100 }));
	});

	it('with a rank’s or an event’s piece, has no button, and says how each in the way is had', () => {
		const { pieces, buttons } = drawn(locale, {
			...bare,
			accessory: 'crown',
			neck: 'medal',
			pattern: 'dots',
		});
		expect(buttons).toEqual([]);
		expect(pieces).toEqual([
			`${t('character.accessory.crown')} ${t('account.rankEarns', { rank: t('profile.rank.gold') })}`,
			`${t('character.neck.medal')} ${t('account.eventGives.night_winner')}`,
		]);
	});
});
