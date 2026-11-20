// The bar drawn to HTML. Its first button: in a room, Invite, with its share icon, which opens
// nothing of the app's; out of one, Friends in its place, which opens its sheet and waits while the
// player may not play yet; and neither where the player may not invite. The bar's Profile: the
// player's level on its chip and their coins by a coin, as each language writes them, on a phone and
// a computer alike; its name, its word, which a phone's bar leaves to screen readers, then the level
// and the coins in words; the place the coins hold before they come; and each time it's drawn, the
// numbers it's given then.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ICONS, type Layout } from '@partydita/ui';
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
	/** In a room where the player may invite, unless told otherwise. */
	readonly first?: 'invite' | 'friends' | 'none';
	/** Whether Friends' sheet is open, out of a room. */
	readonly friendsOpen?: boolean;
	readonly canPlay?: boolean;
}

function draw(drawn: Drawn = {}): string {
	const { locale = 'en', layout = 'phone', level = LUNA.level, first = 'invite' } = drawn;
	const coins = 'coins' in drawn ? drawn.coins : 245;
	return render(PlazaBar, {
		props: {
			i18n: { locale, t: translator(locale), setLocale() {} },
			layout,
			player: { ...LUNA, level },
			coins,
			canPlay: drawn.canPlay ?? true,
			busy: false,
			tip: false,
			invite: first === 'invite' ? () => {} : undefined,
			friends: first === 'friends' ? { open: drawn.friendsOpen ?? false, onOpen() {} } : undefined,
			profileOpen: false,
			onPlay() {},
			onProfile() {},
			onCloseTip() {},
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

/** The bar's first button, Invite or Friends, whole, or nothing. */
const firstOf = (html: string): string =>
	/<button[^>]*class="tab invite[^"]*"[\s\S]*?<\/button>/.exec(html)?.[0] ?? '';

/** The opening tag of the bar's first button. */
const tagOf = (html: string): string => /<button[^>]*>/.exec(firstOf(html))?.[0] ?? '';

/** Whether a piece of HTML draws the icon `name`, by the first of its paths. */
const draws = (html: string, name: keyof typeof ICONS): boolean =>
	html.includes(`d="${ICONS[name][0]}"`);

/** The class of each of the bar's buttons, in the page's order, without Svelte's own. */
const buttonsIn = (html: string): string[] =>
	[...html.matchAll(/<button[^>]*class="([^"]*)"/g)].map(([, names = '']) =>
		names
			.split(' ')
			.filter((name) => !name.startsWith('svelte-'))
			.join(' '),
	);

/** A button's words, as one line. */
const wordsOf = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('the bar’s Invite', () => {
	it.each(LOCALES)('is named Invite, with the share icon, in a room, in %s', (locale) => {
		const t = translator(locale);
		for (const layout of ['phone', 'computer'] as const) {
			const button = firstOf(draw({ locale, layout }));
			expect(wordsOf(button)).toBe(t('room.invite'));
			expect(draws(button, 'share')).toBe(true);
			expect(draws(button, 'friends')).toBe(false);
		}
	});

	it('opens nothing of the app’s, so it says it opens no dialog and isn’t expanded', () => {
		const tag = tagOf(draw());
		expect(tag).not.toContain('aria-haspopup');
		expect(tag).not.toContain('aria-expanded');
		expect(tag).not.toContain('disabled');
	});

	it('is left out where the player may not invite, Play and Profile still there', () => {
		for (const layout of ['phone', 'computer'] as const) {
			const html = draw({ layout, first: 'none' });
			expect(firstOf(html)).toBe('');
			expect(buttonsIn(html)).toEqual(
				layout === 'computer' ? ['tab profile', 'play'] : ['play', 'tab profile'],
			);
		}
	});

	it('comes first in a computer’s dock, and before Play on a phone', () => {
		expect(buttonsIn(draw({ layout: 'computer' }))).toEqual(['tab invite', 'tab profile', 'play']);
		expect(buttonsIn(draw({ layout: 'phone' }))).toEqual(['tab invite', 'play', 'tab profile']);
	});
});

describe('the bar’s Friends, out of a room', () => {
	it.each(LOCALES)('is named Friends, with its own icon, in Invite’s place, in %s', (locale) => {
		const t = translator(locale);
		const button = firstOf(draw({ locale, first: 'friends' }));
		expect(wordsOf(button)).toBe(t('bar.friends'));
		expect(draws(button, 'friends')).toBe(true);
		expect(draws(button, 'share')).toBe(false);
	});

	it('says it opens a dialog, and whether it’s open', () => {
		expect(tagOf(draw({ first: 'friends' }))).toContain('aria-haspopup="dialog"');
		expect(tagOf(draw({ first: 'friends' }))).toContain('aria-expanded="false"');
		expect(tagOf(draw({ first: 'friends', friendsOpen: true }))).toContain('aria-expanded="true"');
	});

	it('waits, as Play does, while the player may not play yet', () => {
		expect(tagOf(draw({ first: 'friends', canPlay: false }))).toContain('disabled');
		expect(tagOf(draw({ first: 'friends' }))).not.toContain('disabled');
	});
});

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

	it.each(LOCALES)(
		'is named by its word, then the level and the coins in words, in %s',
		(locale) => {
			const t = translator(locale);
			for (const layout of ['phone', 'computer'] as const) {
				const button = profileOf(draw({ locale, layout }));
				expect(button).not.toContain('aria-label');
				expect(heardIn(button)).toBe(
					[
						t('bar.profile'),
						t('member.levelLabel', { level: 7 }),
						t('profile.coins', { count: 245 }),
					].join(' '),
				);
			}
		},
	);

	it('keeps its word, which a phone’s bar shows to screen readers alone', () => {
		for (const layout of ['phone', 'computer'] as const) {
			expect(profileOf(draw({ layout }))).toMatch(/<span class="word[^"]*">Profile<\/span>/);
		}
	});

	it('holds the coins’ place before they come, and shows the level meanwhile', () => {
		const button = profileOf(draw({ coins: undefined }));
		expect(button).toMatch(/<span class="purse[^"]*"><\/span>/);
		expect(heardIn(button)).toBe('Profile Level 7');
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
