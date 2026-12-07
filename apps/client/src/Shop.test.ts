// The Shop drawn to HTML, in English and Spanish, for a profile whose character wears pieces the
// player doesn't own: the coins under the name from the start; the six tabs, the colors' first;
// the two lock looks, a coin and the price where a piece or a gesture is sold, a padlock alone
// where it's earned, in the pills and the swatches alike, with screen readers' words; and the
// foot, from every piece of the look the player doesn't own on a piece's tab, and from the gesture
// picked on the gestures'. Drawing it sends nothing.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { characterKey, type Character, type PlazaGesture, type Shop } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ACCESSORY_NAMES } from './characterChoices';
import { GESTURE_WORDS } from './plazaMoments';
import ShopView from './Shop.svelte';
import { SHOP_TABS, TAB_TITLES, type ShopTab } from './shopTabs';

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
		{ item: 'gesture:bow', price: 50, wearable: false },
		{ item: 'gesture:cumbia', price: 300, wearable: false },
		{ item: 'gesture:laugh', rank: 'silver', wearable: false },
	],
};

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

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

interface Drawn {
	readonly shop?: Shop | null;
	readonly tab?: ShopTab;
	readonly gesture?: PlazaGesture | undefined;
}

/** The Shop drawn for a profile whose character is `character`, and what it shows. */
function drawn(
	locale: Locale,
	character: Character,
	{ shop = SHOP, tab = 'colors', gesture }: Drawn = {},
) {
	const html = render(ShopView, {
		props: {
			i18n: i18nIn(locale),
			session: { send: unsent, replaceWith: unsent },
			user: { id: 'p-luna', name: 'Luna', character: characterKey(character) },
			threeD: false,
			shop: shop ?? undefined,
			buy: unsent,
			onSaved: unsent,
			onSpent: unsent,
			onTry: () => {},
			onPlay: unsent,
			onMaintenance: unsent,
			opensOn: tab,
			picks: gesture,
		},
	}).body;
	// What's after the tag that holds `from`, up to `to`, or to the end.
	const between = (from: string, to: string): string => {
		const start = html.indexOf('>', html.indexOf(from)) + 1;
		return html.slice(start, to ? html.indexOf(to, start) : undefined);
	};
	const foot = between('class="foot', '');
	return {
		html,
		about: textOf(between('class="about', '</div>')),
		tabs: [...between('role="radiogroup"', '</div>').matchAll(/<label[\s\S]*?<\/label>/g)].map(
			([label]) => ({ text: textOf(label), checked: /\schecked/.test(label) }),
		),
		line: textOf(between('class="line', '<div class="action')),
		action: textOf(between('class="action', '')),
		buttons: [...foot.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(([, inner = '']) =>
			textOf(inner),
		),
	};
}

const bare: Character = { body: 'pink', accessory: 'none', accent: 'white' };

describe.each(LOCALES)('Shop in %s', (locale) => {
	const t = translator(locale);
	const coins = (count: number) => t('profile.coins', { count });

	it('shows the player’s coins under their name from the start', () => {
		expect(drawn(locale, bare).about).toContain(`Luna ${coins(250)}`);
		expect(drawn(locale, bare, { shop: null }).about).not.toContain(coins(250));
	});

	it('has six tabs, the colors’ first and showing, and opens on another where asked', () => {
		const { tabs } = drawn(locale, bare);
		expect(tabs.map(({ text }) => text)).toEqual(SHOP_TABS.map((tab) => t(TAB_TITLES[tab])));
		expect(tabs.map(({ checked }) => checked)).toEqual([true, false, false, false, false, false]);
		const gestures = drawn(locale, bare, { tab: 'gestures' }).tabs;
		expect(gestures.map(({ checked }) => checked)).toEqual([
			false,
			false,
			false,
			false,
			false,
			true,
		]);
	});

	it('marks a piece for sale with a coin and its price, and an earned one with a padlock alone', () => {
		const { html } = drawn(locale, bare, { tab: 'accessory' });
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

	it('lists every gesture on its tab, one for sale with its price, one earned with a padlock', () => {
		const { html } = drawn(locale, bare, { tab: 'gestures' });
		const pill = (gesture: PlazaGesture): string => {
			const start = html.indexOf(`>${t(GESTURE_WORDS[gesture])}`) + 1;
			return html.slice(start, html.indexOf('</label>', start));
		};
		for (const gesture of Object.keys(GESTURE_WORDS) as PlazaGesture[]) {
			expect(html).toContain(`>${t(GESTURE_WORDS[gesture])}`);
		}
		expect(textOf(pill('bow'))).toBe(`${t('moments.gesture.bow')} 50 ${coins(50)}`);
		expect(pill('laugh')).toContain('class="icon');
		expect(textOf(pill('wave'))).toBe(t('moments.gesture.wave'));
	});

	it('saves a look that is all the player’s, with nothing on its line', () => {
		const { line, buttons } = drawn(locale, { ...bare, accessory: 'beanie' });
		expect(line).toBe('');
		expect(buttons).toEqual([t('account.save')]);
	});

	it('buys and wears two pieces the coins pay for: each with its price on its line, and their total', () => {
		const { line, buttons } = drawn(locale, { ...bare, accessory: 'flower', pattern: 'dots' });
		expect(line).toBe(
			`${t('character.accessory.flower')} 100 ${coins(100)} ${t('character.pattern.dots')} 100 ${coins(100)}`,
		);
		expect(buttons).toEqual([t('account.buyAndWear', { count: 200 })]);
	});

	it('with too few coins, has no button, names each piece in the way and how many more coins it takes', () => {
		const { line, action, buttons } = drawn(locale, {
			...bare,
			accessory: 'flower',
			face: 'glasses',
			pattern: 'dots',
		});
		expect(buttons).toEqual([]);
		expect(line).toContain(t('character.face.glasses'));
		expect(action).toBe(t('account.coinsShort', { count: 100 }));
	});

	it('with a rank’s or an event’s piece, has no button, names each in the way, and says how the tab’s is had', () => {
		const look = { ...bare, accessory: 'crown', neck: 'medal', pattern: 'dots' } as const;
		const neck = drawn(locale, look, { tab: 'neck' });
		expect(neck.buttons).toEqual([]);
		expect(neck.line).toBe(`${t('character.accessory.crown')} ${t('character.neck.medal')}`);
		expect(neck.action).toBe(t('account.eventGives.night_winner'));
		// On a tab with none of them, the first's.
		expect(drawn(locale, look).action).toBe(
			t('account.rankEarns', { rank: t('profile.rank.gold') }),
		);
	});

	it('opened on a gesture, as from the gestures’ sheet, shows it picked on the gestures’ tab', () => {
		const { html, tabs } = drawn(locale, bare, { tab: 'gestures', gesture: 'cumbia' });
		expect(tabs.at(-1)).toEqual({ text: t('moments.gestures'), checked: true });
		const picked = [...html.matchAll(/<label class="pill[\s\S]*?<\/label>/g)]
			.map(([label]) => label)
			.filter((label) => /\schecked/.test(label));
		expect(picked.map((label) => textOf(label))).toEqual([
			`${t('moments.gesture.cumbia')} 300 ${coins(300)}`,
		]);
	});

	it('on the gestures’ tab, buys the gesture picked for its price, whatever the look', () => {
		const look = { ...bare, accessory: 'flower' } as const;
		const { line, buttons } = drawn(locale, look, { tab: 'gestures', gesture: 'bow' });
		expect(line).toBe(`${t('moments.gesture.bow')} 50 ${coins(50)}`);
		expect(buttons).toEqual([t('account.buyFor', { count: 50 })]);
	});

	it('on the gestures’ tab, says how many more coins one takes, or how one is earned, with no button', () => {
		const short = drawn(locale, bare, { tab: 'gestures', gesture: 'cumbia' });
		expect(short.buttons).toEqual([]);
		expect(short.action).toBe(t('account.coinsShort', { count: 50 }));
		const earned = drawn(locale, bare, { tab: 'gestures', gesture: 'laugh' });
		expect(earned.buttons).toEqual([]);
		expect(earned.action).toBe(t('account.rankEarns', { rank: t('profile.rank.silver') }));
	});

	it('on the gestures’ tab, offers nothing for one that’s the player’s, or none picked', () => {
		for (const gesture of ['wave', undefined] as const) {
			const { line, action, buttons } = drawn(locale, bare, { tab: 'gestures', gesture });
			expect([line, action, buttons]).toEqual(['', '', []]);
		}
	});
});
