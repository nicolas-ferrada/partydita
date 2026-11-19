// The bar's Profile drawn to HTML: the player's level on its chip and their coins by a coin, as each
// language writes them, on a phone and a computer alike; the word that names it, which a phone's
// bar leaves to screen readers; the level and the coins heard after its name; the place the coins
// hold before they come; and each time it's drawn, the numbers it's given then.
import { LOCALES, translator, type Locale } from '@partydita/core';
import type { Layout } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PlazaBar from './PlazaBar.svelte';

const LUNA = { id: 'p-luna', name: 'Luna', avatar: null, level: 7 };

interface Drawn {
	readonly locale?: Locale;
	readonly layout?: Layout;
	readonly level?: number;
	/** 245 where it's left out, and none where it's undefined. */
	readonly coins?: number | undefined;
}

function draw(drawn: Drawn = {}): string {
	const { locale = 'en', layout = 'phone', level = LUNA.level } = drawn;
	const coins = 'coins' in drawn ? drawn.coins : 245;
	return render(PlazaBar, {
		props: {
			i18n: { locale, t: translator(locale), setLocale() {} },
			layout,
			player: { ...LUNA, level },
			coins,
			canPlay: true,
			busy: false,
			tip: false,
			friendsOpen: false,
			profileOpen: false,
			onFriends() {},
			onPlay() {},
			onProfile() {},
			onCloseTip() {},
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

/** Profile's button, whole. */
const profileOf = (html: string): string =>
	/<button[^>]*class="tab profile[^"]*"[\s\S]*?<\/button>/.exec(html)?.[0] ?? '';

/** What a piece of HTML shows, without what's hidden from the eyes alone. */
const shownIn = (html: string): string =>
	[...html.matchAll(/<span[^>]*aria-hidden="true"[^>]*>([^<]*)<\/span>/g)]
		.map(([, text]) => text)
		.filter((text) => text !== '')
		.join(' ');

/** What screen readers hear of a piece of HTML: its words, without what's hidden from them. */
const heardIn = (html: string): string =>
	html
		.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** The part of Profile its description points at. */
function describedIn(button: string): string {
	const id = /aria-describedby="([^"]+)"/.exec(button)?.[1];
	const start = button.indexOf(`id="${id}"`);
	expect(start).toBeGreaterThan(-1);
	return button.slice(button.lastIndexOf('<span', start));
}

describe('the bar’s Profile', () => {
	it.each(LOCALES)('shows the level and the coins as %s writes them', (locale) => {
		const t = translator(locale);
		for (const layout of ['phone', 'computer'] as const) {
			const shown = shownIn(profileOf(draw({ locale, layout, coins: 12_500 })));
			expect(shown).toContain(t('member.level', { level: 7 }));
			expect(shown).toContain(new Intl.NumberFormat(locale).format(12_500));
		}
	});

	it('writes the coins in each language’s own way', () => {
		expect(shownIn(profileOf(draw({ coins: 12_500 })))).toContain('12,500');
		expect(shownIn(profileOf(draw({ locale: 'es', coins: 12_500 })))).toContain('12.500');
	});

	it.each(LOCALES)('is named by its word alone, and described by the numbers, in %s', (locale) => {
		const t = translator(locale);
		const button = profileOf(draw({ locale }));
		expect(button).toContain(`aria-label="${t('bar.profile')}"`);
		expect(heardIn(describedIn(button))).toBe(
			`${t('member.levelLabel', { level: 7 })} ${t('profile.coins', { count: 245 })}`,
		);
	});

	it('keeps its word, which a phone’s bar shows to screen readers alone', () => {
		for (const layout of ['phone', 'computer'] as const) {
			expect(profileOf(draw({ layout }))).toMatch(/<span class="word[^"]*">Profile<\/span>/);
		}
	});

	it('holds the coins’ place before they come, and shows the level meanwhile', () => {
		const button = profileOf(draw({ coins: undefined }));
		expect(button).toMatch(/<span class="purse[^"]*"><\/span>/);
		expect(heardIn(describedIn(button))).toBe('Level 7');
	});

	it('shows a guest’s first level and no coins as they are', () => {
		const shown = shownIn(profileOf(draw({ level: 1, coins: 0 })));
		expect(shown).toContain('Lv 1');
		expect(shown).toContain('0');
	});

	it('draws the numbers it’s given each time, as a game gives XP or coins', () => {
		expect(shownIn(profileOf(draw({ level: 7, coins: 245 })))).toBe('Lv 7 245');
		expect(shownIn(profileOf(draw({ level: 8, coins: 263 })))).toBe('Lv 8 263');
	});
});
