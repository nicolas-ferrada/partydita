// The bar drawn to HTML. Its first button: Invite, with its share icon, which opens nothing of the
// app's, and waits, out of reach, while the player's room isn't there; and none where the player
// may not invite. The bar's Profile: the
// player's level on its chip and their coins by a coin, as each language writes them, on a phone and
// a computer alike; its name, its word, which a phone's bar leaves to screen readers, then the level
// and the coins in words; the place the coins hold before they come; and each time it's drawn, the
// numbers it's given then. In a public room, the chip over Play, in the first-time tip's place: the
// game picked and its seconds, then the word that joins it, who arrived while it counts, and with a
// game running, the way into it, or from the room's audience, the way to watch it. Where neither
// shows, the community's game night: its name, when it starts or that it's on, what it is, its
// close and "Join", which leads to the community's invite.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ICONS, type Layout } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { COMMUNITY_INVITE } from './communityLinks';
import { nightWhen, type NightBubble } from './communityNight';
import PlazaBar from './PlazaBar.svelte';
import type { PlazaJoin } from './plazaJoin';
import type { PublicCountdown } from './publicCountdown';

const LUNA = { id: 'p-luna', name: 'Luna', avatar: null, level: 7 };

interface Drawn {
	readonly locale?: Locale;
	readonly layout?: Layout;
	readonly level?: number;
	/** 245 where it's left out, and none where it's undefined. */
	readonly coins?: number | undefined;
	/**
	 * In a room where the player may invite, unless told otherwise: Invite waiting for the room, or
	 * none.
	 */
	readonly first?: 'invite' | 'waiting' | 'none';
	readonly canPlay?: boolean;
	/** Whether the first-time tip shows: not unless told. */
	readonly tip?: boolean;
	readonly join?: PlazaJoin;
	/** The community night's bubble over Play, which nothing closes: none unless told. */
	readonly night?: NightBubble;
}

function draw(drawn: Drawn = {}): string {
	const { locale = 'en', layout = 'phone', level = LUNA.level, first = 'invite' } = drawn;
	const coins = 'coins' in drawn ? drawn.coins : 245;
	return render(PlazaBar, {
		props: {
			i18n: { locale, offered: LOCALES, t: translator(locale), setLocale() {} },
			layout,
			player: { ...LUNA, level },
			coins,
			canPlay: drawn.canPlay ?? true,
			busy: false,
			tip: drawn.tip ?? false,
			...(drawn.join && { join: drawn.join }),
			...(drawn.night && {
				night: {
					bubble: drawn.night,
					links: { invite: COMMUNITY_INVITE, open: undefined },
					onClose() {},
				},
			}),
			invite: first === 'invite' ? () => {} : undefined,
			inviteWaits: first === 'waiting',
			profileOpen: false,
			onPlay() {},
			onProfile() {},
			onCloseTip() {},
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

/** The bar's first button, Invite, whole, or nothing. */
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

describe('the bar’s Invite while the player’s room isn’t there', () => {
	it.each(LOCALES)('stays in its place, the same button, out of reach, in %s', (locale) => {
		const t = translator(locale);
		for (const layout of ['phone', 'computer'] as const) {
			const html = draw({ locale, layout, first: 'waiting' });
			expect(wordsOf(firstOf(html))).toBe(t('room.invite'));
			expect(draws(firstOf(html), 'share')).toBe(true);
			expect(tagOf(html)).toContain('disabled');
			expect(buttonsIn(html)).toEqual(buttonsIn(draw({ layout })));
		}
	});

	it('waits even where the player may play, as their room comes', () => {
		expect(tagOf(draw({ first: 'waiting', canPlay: true }))).toContain('disabled');
		expect(tagOf(draw({ first: 'waiting', canPlay: false }))).toContain('disabled');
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

describe('a public room’s chip over Play', () => {
	// The server's time as the bar is drawn.
	const NOW = 1_793_551_000_000;
	const SHUFFLE = { en: 'Shuffle', es: 'Zapping', pt: 'Zapping' };
	const inMs = (ms: number, extra: Partial<PublicCountdown> = {}): PlazaJoin => ({
		kind: 'countdown',
		countdown: { startAt: NOW + ms, clock: { now: () => NOW }, game: SHUFFLE, ...extra },
	});
	const NEXT_ROUND: PlazaJoin = { kind: 'nextRound' };
	/** The chip's status, as drawn, or '' where there's none. */
	const statusOf = (html: string): string =>
		/<div class="join[^"]*" role="status">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
	/** The chip itself, a button, as drawn, or ''. */
	const chipOf = (html: string): string =>
		/<button type="button" class="chip[^"]*"[^>]*>[\s\S]*?<\/button>/.exec(statusOf(html))?.[0] ??
		'';
	/** The opening tag of Play. */
	const playOf = (html: string): string => /<button[^>]*class="play[^>]*>/.exec(html)?.[0] ?? '';

	it.each(LOCALES)(
		'names the game picked and its seconds, a timer, then the word that joins it, in %s',
		(locale) => {
			const t = translator(locale);
			const chip = chipOf(draw({ locale, join: inMs(14_200) }));
			expect(chip).toMatch(/<svg[^>]*aria-hidden="true"/);
			// Named by its two parts, since a timer gives a button none of its words.
			const [, count, word] = /aria-labelledby="([^" ]+) ([^"]+)"/.exec(chip) ?? [];
			expect(chip).toContain(`<span id="${count}" role="timer">`);
			expect(chip).toContain(`<span id="${word}">· ${t('bar.join')}</span>`);
			expect(wordsOf(chip)).toBe(
				`${t('bar.startsIn', { game: SHUFFLE[locale], seconds: '15' })} · ${t('bar.join')}`,
			);
		},
	);

	it.each(LOCALES)('offers the next round while a game runs, in %s', (locale) => {
		const chip = chipOf(draw({ locale, join: NEXT_ROUND }));
		expect(wordsOf(chip)).toBe(translator(locale)('bar.nextRound'));
		expect(chip).not.toContain('role="timer"');
	});

	it.each(LOCALES)(
		'offers the room’s audience the game to watch, after why where the room is full, in %s',
		(locale) => {
			const t = translator(locale);
			const full = chipOf(draw({ locale, join: { kind: 'watch', full: true } }));
			expect(wordsOf(full)).toBe(`${t('bar.roomFull')} · ${t('audienceGame.watch')}`);
			expect(full).toMatch(/<svg[^>]*aria-hidden="true"/);
			expect(full).not.toContain('role="timer"');
			const seat = chipOf(draw({ locale, join: { kind: 'watch', full: false } }));
			expect(wordsOf(seat)).toBe(t('audienceGame.watch'));
		},
	);

	it('takes the first-time tip’s place, Play described by nothing meanwhile', () => {
		for (const join of [inMs(15_000), NEXT_ROUND, { kind: 'watch', full: true } as const]) {
			const html = draw({ tip: true, join });
			expect(html).not.toContain(translator('en')('bar.playTip'));
			expect(playOf(html)).not.toContain('aria-describedby');
		}
		const tip = draw({ tip: true });
		expect(tip).toContain(translator('en')('bar.playTip'));
		expect(playOf(tip)).toMatch(/aria-describedby="[^"]*-tip"/);
	});

	it('keeps an empty status in its place otherwise, for a screen reader to hear it as it comes', () => {
		for (const layout of ['phone', 'computer'] as const) {
			expect(draw({ layout })).toMatch(/<div class="join[^"]*" role="status"><\/div>/);
		}
	});

	it('says who arrived while it counts, over it, in the same status', () => {
		const status = statusOf(draw({ join: inMs(20_000, { arrived: 'Beto' }) }));
		expect(status).toMatch(
			/^<p class="arrived[^"]*">Beto arrived<\/p>\s*<button type="button" class="chip/,
		);
	});

	it('counts its last seconds in the chip alone, nothing big over the plaza', () => {
		const html = draw({ join: inMs(2_500) });
		expect(html).not.toContain('class="last');
		expect(wordsOf(chipOf(html))).toBe(
			`${translator('en')('bar.startsIn', { game: SHUFFLE.en, seconds: '3' })} · Join`,
		);
	});

	it('shows nothing of the countdown before the server’s clock is known', () => {
		expect(statusOf(draw({ join: inMs(2_000, { clock: { now: () => null } }) }))).toBe('');
	});
});

describe('the community night’s bubble over Play', () => {
	// Friday 2026-12-18 at 23:00 UTC.
	const AT = Date.UTC(2026, 11, 18, 23, 0);
	const UPCOMING: NightBubble = { phase: 'upcoming', at: AT };
	const NOW: NightBubble = { phase: 'now', at: AT };
	/** The bubble, as drawn, or ''. */
	const bubbleOf = (html: string): string =>
		/<section class="night[^"]*"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
	/** Its words, as screen readers read them before its close and "Join". */
	const wordsIn = (html: string): string =>
		wordsOf(/<p class="words[^"]*"[^>]*>[\s\S]*?<\/p>/.exec(bubbleOf(html))?.[0] ?? '');
	/** Its "Join", a link. */
	const joinOf = (html: string): string =>
		/<a[^>]*class="join[\s\S]*?<\/a>/.exec(bubbleOf(html))?.[0] ?? '';

	it.each(LOCALES)(
		'says the night’s name, its date and time, and what it is, before it starts, in %s',
		(locale) => {
			const t = translator(locale);
			for (const layout of ['phone', 'computer'] as const) {
				const html = draw({ locale, layout, night: UPCOMING });
				expect(wordsIn(html)).toBe(
					`${t('bar.night')} ${nightWhen(locale, AT)} ${t('bar.nightLine')}`,
				);
			}
		},
	);

	it.each(LOCALES)('says it’s on now in its date’s place, from its start, in %s', (locale) => {
		const t = translator(locale);
		const html = draw({ locale, night: NOW });
		expect(wordsIn(html)).toBe(`${t('bar.night')} ${t('bar.nightNow')} ${t('bar.nightLine')}`);
		expect(wordsIn(html)).not.toContain(nightWhen(locale, AT));
	});

	it.each(LOCALES)(
		'closes from a named button, then joins by the community’s invite, in %s',
		(locale) => {
			const t = translator(locale);
			const bubble = bubbleOf(draw({ locale, night: UPCOMING }));
			expect(bubble).toMatch(
				new RegExp(`<button type="button" class="close[^"]*" aria-label="${t('bar.nightClose')}"`),
			);
			expect(bubble.indexOf('class="close')).toBeLessThan(bubble.indexOf('class="join'));
			const join = joinOf(draw({ locale, night: UPCOMING }));
			expect(join).toContain(`href="${COMMUNITY_INVITE}"`);
			expect(join).toContain('target="_blank"');
			expect(wordsOf(join)).toBe(t('bar.join'));
		},
	);

	it('names itself by the night, and describes "Join" by its words', () => {
		const bubble = bubbleOf(draw({ night: UPCOMING }));
		const [, name] = /aria-labelledby="([^"]+)"/.exec(bubble) ?? [];
		expect(bubble).toMatch(new RegExp(`id="${name}"[^>]*>[\\s\\S]*?Noche Partydita</span>`));
		const [, words] = /aria-describedby="([^"]+)"/.exec(joinOf(draw({ night: UPCOMING }))) ?? [];
		expect(bubble).toMatch(new RegExp(`<p class="words[^"]*" id="${words}"`));
	});

	it('gives way to a public room’s chip and to the first-time tip', () => {
		const html = draw({ night: UPCOMING, tip: true });
		expect(bubbleOf(html)).toBe('');
		expect(html).toContain(translator('en')('bar.playTip'));
		for (const join of [{ kind: 'nextRound' }, { kind: 'watch', full: true }] as const) {
			expect(bubbleOf(draw({ night: UPCOMING, join }))).toBe('');
			expect(bubbleOf(draw({ night: UPCOMING, join, tip: true }))).toBe('');
		}
		expect(bubbleOf(draw({ night: UPCOMING }))).not.toBe('');
	});

	it('leaves Play described by nothing', () => {
		const html = draw({ night: UPCOMING });
		expect(/<button[^>]*class="play[^>]*>/.exec(html)?.[0]).not.toContain('aria-describedby');
	});

	it('shows nothing where the view carries no night', () => {
		expect(bubbleOf(draw())).toBe('');
	});
});
