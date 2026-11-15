// A game's screen drawn to HTML: the room's LIVE mark after the way back while anyone in the room
// streams, wherever the plaza is beside it, with its words for screen readers, in every language the
// app ships; and none while nobody does. And how many are in the room's audience, before the sound's
// button, while anyone is. And the way back, the sound and the plaza's eye named by their words, the
// eye crossed out to hide the plaza and open to show it; and where they go, as the plaza beside the
// game says. Whether a computer shows the way back's words is the page's layout, which only a
// browser can tell: the headless checks measure it. And its row hidden while the page puts its
// buttons in the places the game's header lends, where only a browser moves them, so the headless
// checks see them there.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ICONS, type I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import GameScreen from './GameScreen.svelte';
import type { HeaderPlaces } from '@partydita/game-kit';
import { createHeaderEnds } from './headerEnds';

/** The LIVE chip, by its live form. */
const LIVE = /class="chip live[\s"]/;

/** Where the plaza goes beside the game, as the page lays it out, or none. */
type Strip = 'wide' | 'band' | 'column' | null;

const STRIPS: readonly Strip[] = ['wide', 'band', 'column', null];

function screenIn(
	locale: Locale,
	{
		live = false,
		strip = 'wide' as Strip,
		audience = 0,
		plazaHidden = false,
		muted = false,
		inHeader = false,
		lent = false,
	} = {},
): string {
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
	const headerEnds = createHeaderEnds();
	// What the screen asks for as it's drawn, which a server render doesn't run.
	headerEnds.want(inHeader);
	if (lent) headerEnds.lend({ start: {}, end: {} } as unknown as HeaderPlaces, () => {});
	return render(GameScreen, {
		props: {
			i18n,
			host: { attach: () => () => {}, retry() {}, headerEnds },
			state: { kind: 'playing', table: 'games' },
			shown: true,
			strip,
			inHeader,
			canHide: true,
			plazaHidden,
			live,
			audience,
			muted,
			soundOpen: false,
			onBack() {},
			onTogglePlaza() {},
			onSound() {},
		},
	}).body.replace(/<!--.*?-->/g, '');
}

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
		expect(screenIn('en', { strip: 'band' })).toMatch(/class="screen band svelte-/);
		expect(screenIn('en', { strip: null })).toMatch(/class="screen full svelte-/);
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

describe('a game’s screen’s buttons in the game’s header row', () => {
	it('hides its own row while the game’s header lends places for them, keeping them all', () => {
		for (const live of [false, true]) {
			const html = screenIn('en', { strip: null, inHeader: true, lent: true, live, audience: 3 });
			expect(html).toMatch(/class="screen full moved/);
			expect(backOf(html)).toContain(`>${translator('en')('table.back')}</span>`);
			expect(buttonsOf(toolsOf(html))).toHaveLength(2);
			expect(chipsOf(html)).toContain('class="crowd');
		}
	});

	it('keeps its own row while the game’s header lends no places, as while the game loads', () => {
		const html = screenIn('en', { strip: null, inHeader: true, live: true, audience: 3 });
		expect(html).toMatch(/class="screen full svelte-/);
		expect(chipsOf(html)).toMatch(LIVE);
		expect(buttonsOf(toolsOf(html))).toHaveLength(2);
	});

	it('keeps its own row where the page keeps them out of the header, whatever lends places', () => {
		for (const strip of STRIPS) {
			const html = screenIn('en', { strip, lent: true });
			expect(html, `${strip}`).not.toMatch(/class="screen[^"]* moved/);
		}
	});
});
