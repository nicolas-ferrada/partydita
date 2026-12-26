// A game's screen drawn to HTML: the room's LIVE mark after the way back while anyone in the room
// streams, wherever the plaza is beside it, with its words for screen readers, in every language the
// app ships; and none while nobody does. And how many are in the room's audience, before the sound's
// button, while anyone is. And the night's final's mark, which beside the plaza's band is for
// screen readers alone. And the way back, the sound and the plaza's eye named by their words, the
// eye crossed out to hide the plaza and open to show it; and where they go, as the plaza beside the
// game says. While the player only watches the game, the chip that says so, under the buttons, and
// that they play at the next round where the room seats them then, gone while they play. And a game
// whose module didn't come: why, with "Try again", or, where a newer build took it away, that a new
// version is ready, with the platform's relaunch. Whether a computer shows the way back's words is
// the page's layout, which only a browser can tell: the headless checks measure it.
import { LOCALES, translator, type Locale, type Platform } from '@partydita/core';
import { ICONS, type I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GameScreen from './GameScreen.svelte';

/** The LIVE chip, by its live form. */
const LIVE = /class="chip live[\s"]/;

/** Where the plaza goes beside the game, as the page lays it out, or none. */
type Strip = 'wide' | 'band' | 'column' | null;

const STRIPS: readonly Strip[] = ['wide', 'band', 'column', null];

const RELOAD: Platform['relaunch'] = {
	available: true,
	label: 'newVersion.reload',
	missingGame: 'newVersion.missingGame',
	run() {},
};

function screenIn(
	locale: Locale,
	{
		live = false,
		strip = 'wide' as Strip,
		alone = false,
		audience = 0,
		final = false,
		watching = false,
		nextRound = false,
		plazaHidden = false,
		muted = false,
		kind = 'playing' as 'playing' | 'failed' | 'outdated',
	} = {},
): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(GameScreen, {
		props: {
			i18n,
			host: { attach: () => () => {}, retry() {} },
			state: { kind, table: 'games' },
			shown: true,
			strip,
			alone,
			canHide: !alone,
			plazaHidden,
			live,
			audience,
			final,
			watching,
			nextRound,
			muted,
			soundOpen: false,
			onBack() {},
			onTogglePlaza() {},
			onSound() {},
			relaunch: RELOAD,
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** Why the game isn't there, in words, and its button's. */
const noteOf = (html: string) => {
	const note = /<div class="note failed[^"]*" role="alert">(.*?)<\/div>/s.exec(html)?.[1] ?? '';
	return {
		said: /<p[^>]*>(.*?)<\/p>/s.exec(note)?.[1] ?? '',
		buttons: [...note.matchAll(/<button[^>]*>(.*?)<\/button>/gs)].map(([, inside = '']) =>
			inside.replace(/<[^>]+>/g, '').trim(),
		),
	};
};

describe.each(LOCALES)('a game whose module didn’t come, in %s', (locale) => {
	const t = translator(locale);

	it('says it couldn’t load the game, with “Try again”', () => {
		expect(noteOf(screenIn(locale, { kind: 'failed' }))).toEqual({
			said: t('game.loadFailed'),
			buttons: [t('failure.retry')],
		});
	});

	it('says a new version is ready, with the platform’s relaunch, where a newer build took it away', () => {
		expect(noteOf(screenIn(locale, { kind: 'outdated' }))).toEqual({
			said: t('newVersion.title'),
			buttons: [t('newVersion.reload')],
		});
	});

	it('says nothing of either while it plays', () => {
		expect(noteOf(screenIn(locale))).toEqual({ said: '', buttons: [] });
	});
});

/** The way back, as HTML. */
const backOf = (html: string): string =>
	/<button type="button" class="back[^"]*">(.*?)<\/button>/s.exec(html)?.[1] ?? '';

/** What goes between the way back and the sound's button, as HTML. */
const chipsOf = (html: string): string =>
	/<div class="chips[^"]*">(.*?)<div class="tools/s.exec(html)?.[1] ?? '';

/** The buttons after the room's chips, the sound's first, as HTML. */
const toolsOf = (html: string): string =>
	/<div class="tools[^"]*">(.*?)<div class="stage/s.exec(html)?.[1] ?? '';

/** The buttons in `html`, each its own HTML. */
const buttonsOf = (html: string): string[] =>
	[...html.matchAll(/<button\b[^>]*>.*?<\/button>/gs)].map(([button]) => button);

/** Whether `html` draws the chrome's icon `name`. */
const draws = (html: string, name: keyof typeof ICONS): boolean =>
	ICONS[name].every((d) => html.includes(`d="${d}"`));

describe('a game’s screen', () => {
	it('marks the room as live after the way back while anyone streams, wherever the plaza is', () => {
		for (const strip of STRIPS) {
			const html = screenIn('en', { live: true, strip });
			expect(chipsOf(html), `${strip}`).toMatch(LIVE);
			expect(html.indexOf('class="back')).toBeLessThan(html.search(LIVE));
		}
	});

	it('has no mark while nobody streams', () => {
		for (const strip of STRIPS) expect(screenIn('en', { strip })).not.toMatch(LIVE);
	});

	it.each(LOCALES)('shows its word and says the room is live in words, in %s', (locale) => {
		const t = translator(locale);
		const chips = chipsOf(screenIn(locale, { live: true }));
		expect(chips).toContain(`aria-hidden="true">${t('live.chip')}</span>`);
		expect(chips).toContain(`>${t('live.roomLabel')}</span>`);
	});

	it('names where the plaza is, for the page to place its buttons, or that there’s none', () => {
		expect(screenIn('en', { strip: 'wide' })).toMatch(/class="screen wide over/);
		expect(screenIn('en', { strip: 'column' })).toMatch(/class="screen column over/);
		expect(screenIn('en', { strip: 'band' })).toMatch(/class="screen band slim svelte-/);
		expect(screenIn('en', { strip: null })).toMatch(/class="screen full svelte-/);
	});

	it('leaves the screen to the game on a phone turned sideways, with no plaza to hide or show', () => {
		const html = screenIn('en', { strip: null, alone: true, final: true, audience: 3 });
		expect(html).toMatch(/class="screen alone slim svelte-/);
		expect(html).not.toMatch(/class="[^"]*eye/);
		expect(draws(toolsOf(html), 'eye')).toBe(false);
		expect(html).toMatch(/class="final unseen/);
		expect(chipsOf(html)).toContain('3');
	});
});

describe('a game’s screen with an audience', () => {
	it.each(LOCALES)(
		'shows how many are in it before the sound’s button, and says it in words, in %s',
		(locale) => {
			const t = translator(locale);
			for (const strip of STRIPS) {
				const html = screenIn(locale, { audience: 7, strip });
				const chips = chipsOf(html);
				expect(draws(chips, 'eye'), `${strip}`).toBe(true);
				expect(chips).toContain('<span aria-hidden="true">7</span>');
				expect(chips).toContain(`>${t('roomAudience.count', { count: 7 })}</span>`);
				expect(html.indexOf('class="crowd')).toBeLessThan(html.indexOf('class="tools'));
			}
		},
	);

	it('shows nothing of it, nor of the room’s mark, while nobody is in it', () => {
		for (const strip of STRIPS) expect(screenIn('en', { strip })).not.toContain('class="chips');
	});
});

/** The final's mark's classes, or undefined where it doesn't show. */
const finalOf = (html: string): string | undefined =>
	/<span class="(final[^"]*?)(?: svelte-[^"]*)?">/.exec(html)?.[1];

describe('a game’s screen at the night’s final', () => {
	it.each(LOCALES)('marks it and says it counts double, wherever the plaza is, in %s', (locale) => {
		const t = translator(locale);
		for (const strip of STRIPS) {
			const chips = chipsOf(screenIn(locale, { final: true, strip }));
			expect(chips, `${strip}`).toContain(`aria-hidden="true">${t('night.final')}</span>`);
			expect(chips, `${strip}`).toContain(`>${t('night.finalLabel')}</span>`);
		}
	});

	it('says it to screen readers alone beside the band, whose sides it doesn’t fit', () => {
		for (const live of [false, true])
			for (const audience of [0, 3])
				expect(
					finalOf(screenIn('en', { final: true, strip: 'band', live, audience })),
					`live ${live}, audience ${audience}`,
				).toBe('final unseen');
	});

	it('shows it among the room’s chips elsewhere', () => {
		for (const strip of ['wide', 'column', null] as const)
			expect(finalOf(screenIn('en', { final: true, strip, live: true })), `${strip}`).toBe('final');
	});

	it('shows nothing of it at any other game', () => {
		for (const strip of STRIPS) expect(finalOf(screenIn('en', { strip }))).toBeUndefined();
	});
});

describe('a game’s screen’s buttons', () => {
	it.each(LOCALES)(
		'name the way back, the sound and the plaza’s eye by their words, in %s',
		(locale) => {
			const t = translator(locale);
			for (const strip of STRIPS) {
				const html = screenIn(locale, { strip });
				expect(backOf(html)).toContain(`<span class="words`);
				expect(backOf(html)).toContain(`>${t('table.back')}</span>`);
				expect(draws(backOf(html), 'back')).toBe(true);
				const [sound, eye] = buttonsOf(toolsOf(html));
				expect(sound).toContain(`aria-label="${t('sound.title')}"`);
				expect(eye).toContain(`aria-label="${t('table.hidePlaza')}"`);
			}
		},
	);

	it('crosses the eye out to hide the plaza, and shows it open to show it again', () => {
		const [, shown] = buttonsOf(toolsOf(screenIn('en')));
		expect(draws(shown ?? '', 'eyeOff')).toBe(true);
		const [, hidden] = buttonsOf(toolsOf(screenIn('en', { strip: null, plazaHidden: true })));
		expect(hidden).toContain(`aria-label="${translator('en')('table.showPlaza')}"`);
		expect(draws(hidden ?? '', 'eye')).toBe(true);
	});

	it('crosses the speaker out while the sound is off', () => {
		const [on] = buttonsOf(toolsOf(screenIn('en')));
		expect(draws(on ?? '', 'speaker')).toBe(true);
		const [off] = buttonsOf(toolsOf(screenIn('en', { muted: true })));
		expect(draws(off ?? '', 'speakerOff')).toBe(true);
	});

	it('lifts the sound and the eye over the plaza, and not beside its band or over the game', () => {
		for (const strip of ['wide', 'column'] as const)
			for (const button of buttonsOf(toolsOf(screenIn('en', { strip }))))
				expect(button, strip).toMatch(/class="round floating/);
		for (const strip of ['band', null] as const)
			for (const button of buttonsOf(toolsOf(screenIn('en', { strip }))))
				expect(button, `${strip}`).not.toMatch(/floating/);
	});
});

/** What the chip at the top of the game's place says while the player watches, as one line of words. */
const watchingOf = (html: string): string | undefined =>
	/<div class="watching[^"]*" role="status">(.*?)<\/div>/s
		.exec(html)?.[1]
		?.replace(/<svg.*?<\/svg>/gs, '')
		.replace(/<[^>]+>/g, '')
		.replace(/&nbsp;|\u00a0/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** The chip's own HTML, its icon included. */
const chipOf = (html: string): string => /<p class="watch[^"]*">(.*?)<\/p>/s.exec(html)?.[1] ?? '';

describe('a game’s screen while the player watches', () => {
	it.each(LOCALES)('says they watch, with the eye, wherever the plaza is, in %s', (locale) => {
		const t = translator(locale);
		for (const strip of STRIPS) {
			const html = screenIn(locale, { watching: true, strip });
			expect(watchingOf(html), `${strip}`).toBe(t('table.watching'));
			expect(draws(chipOf(html), 'eye'), `${strip}`).toBe(true);
		}
	});

	it.each(LOCALES)(
		'says they play at the next round where the room seats them then, in %s',
		(locale) => {
			const t = translator(locale);
			for (const strip of STRIPS)
				expect(
					watchingOf(screenIn(locale, { watching: true, nextRound: true, strip })),
					`${strip}`,
				).toBe(`${t('table.watching')} · ${t('table.watchingNext')}`);
		},
	);

	it('shows it under the buttons, over the game', () => {
		const html = screenIn('en', { watching: true });
		expect(html.indexOf('class="tools')).toBeLessThan(html.indexOf('class="watching'));
		expect(html.indexOf('class="watching')).toBeLessThan(html.indexOf('class="stage'));
	});

	it('keeps its status empty while the player plays, as once the room seats them', () => {
		for (const strip of STRIPS) {
			expect(watchingOf(screenIn('en', { strip })), `${strip}`).toBe('');
			expect(watchingOf(screenIn('en', { strip, nextRound: true })), `${strip}`).toBe('');
		}
	});
});
