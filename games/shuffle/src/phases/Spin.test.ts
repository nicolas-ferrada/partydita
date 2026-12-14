/// <reference types="vite/client" />
// The spin drawn to HTML, in English and Spanish, as the server's clock finds it: turning, landed,
// with less motion, in the last round, after a skip, and landing on a game this version doesn't have.
import type { OtherGames, Sounds } from '@partydita/game-kit';
import type { ShufflePhaseViews } from '@partydita/protocol';
import { compile } from 'svelte/compiler';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import wheelSource from '../parts/Wheel.svelte?raw';
import { ARCS, POINTER } from '../wheelArt';
import { gamesOf, translatorOf, VIEWS } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import { FLIPS, flipsAt, LANDING_POP, shownAt, SPIN_MS, turnAt, wheelOf } from '../wheel';
import Spin from './Spin.svelte';

const LANGUAGES = { en, es } as const;
type Language = keyof typeof LANGUAGES;

const SPIN = VIEWS.spin as unknown as ShufflePhaseViews['spin'];

/** Mid-spin: six flips in, a game that isn't the pick showing. */
const TURNING = 600;
/** After the landing. */
const LANDED = SPIN_MS + 100;

const silent: Sounds = { play() {} };

/** The spin's HTML, the server's clock `elapsed` ms after the view's spin. */
function draw({
	language = 'en',
	view = SPIN,
	elapsed = LANDED,
	still,
	games,
}: {
	language?: Language;
	view?: ShufflePhaseViews['spin'];
	elapsed?: number;
	still?: boolean;
	games?: OtherGames;
} = {}): string {
	return render(Spin, {
		props: {
			t: translatorOf(LANGUAGES[language]),
			games: games ?? gamesOf(language),
			view,
			clock: { now: () => view.spinAt + elapsed },
			sounds: silent,
			preload() {},
			...(still === undefined ? {} : { still }),
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** The name the wheel shows. */
const shownName = (html: string): string | undefined =>
	/<p class="name shown[^"]*">([^<]*)<\/p>/.exec(html)?.[1];

/** The line under the name, and whether it waits for the landing. */
function lineOf(html: string): { text: string; waiting: boolean } | null {
	const line = /<p class="line([^"]*)"([^>]*)>\s*([^<]*?)\s*<\/p>/.exec(html);
	if (!line) return null;
	return {
		text: line[3] ?? '',
		waiting: /\bwaiting\b/.test(line[1] ?? '') && /aria-hidden="true"/.test(line[2] ?? ''),
	};
}

/** Whether the name's panel is ringed, as it is once the wheel landed. */
const ringed = (html: string): boolean => /class="panel highlight yellow/.test(html);

/** The view's round game's line, as the app gives it. */
const lineFor = (language: Language, id: string): string =>
	gamesOf(language)
		.rounds.find((round) => round.id === id)
		?.line() ?? '';

describe('the spin', () => {
	it('flips through the wheel’s names from the spin, the line waiting for the landing', () => {
		const wheel = wheelOf(SPIN.pool, SPIN.next);
		const id = wheel.games[shownAt(wheel, flipsAt(TURNING))] ?? '';
		expect(id).not.toBe(SPIN.next);
		for (const language of ['en', 'es'] as const) {
			const html = draw({ language, elapsed: TURNING });
			expect(html, language).toContain(LANGUAGES[language].upNext);
			expect(shownName(html), language).toBe(gamesOf(language).name(id));
			expect(lineOf(html), language).toEqual({ text: lineFor(language, SPIN.next), waiting: true });
			expect(ringed(html), language).toBe(false);
		}
	});

	it('lands on the server’s pick, which says its line, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const html = draw({ language });
			expect(shownName(html), language).toBe(gamesOf(language).name(SPIN.next));
			expect(lineOf(html), language).toEqual({
				text: lineFor(language, SPIN.next),
				waiting: false,
			});
			expect(ringed(html), language).toBe(true);
		}
	});

	it('stands on the pick from the start with less motion, its landing still to come', () => {
		const html = draw({ elapsed: TURNING, still: true });
		expect(shownName(html)).toBe(gamesOf('en').name(SPIN.next));
		expect(lineOf(html)?.waiting).toBe(true);
		expect(ringed(html)).toBe(false);
	});

	it('names a game this version doesn’t have “a game”, and says “Let’s play!” for it', () => {
		const view = { ...SPIN, next: 'a_newer_game' };
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf(LANGUAGES[language]);
			const html = draw({ language, view });
			expect(shownName(html), language).toBe(t('unknownGame'));
			expect(lineOf(html)?.text, language).toBe(t('letsPlay'));
		}
	});

	it('warns that the last round counts double, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const double = LANGUAGES[language].lastRound;
			expect(draw({ language, view: { ...SPIN, double: true } }), language).toContain(double);
			expect(draw({ language, elapsed: TURNING, view: { ...SPIN, double: true } })).toContain(
				double,
			);
			expect(draw({ language }), language).not.toContain(double);
		}
	});

	it('leaves the card room on each side for its beat, so that the beat’s peak fits its place', () => {
		for (const elapsed of [TURNING, LANDED]) {
			const room = /<div class="landing[^"]*"[^>]*style="padding-inline: ([\d.]+)%;"/.exec(
				draw({ elapsed }),
			)?.[1];
			expect(room, String(elapsed)).toBeDefined();
			// The card's width at the beat's peak, as a share of its place's.
			const peak = (1 - (2 * Number(room)) / 100) * LANDING_POP;
			expect(peak, String(elapsed)).toBeLessThanOrEqual(1);
			expect(peak, String(elapsed)).toBeGreaterThan(0.999);
		}
	});

	it('says which game the host just skipped, in each language', () => {
		const view = { ...SPIN, skippedNow: 'rate' };
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf(LANGUAGES[language]);
			const skipped = t('skipped', { game: gamesOf(language).name('rate') ?? '' });
			expect(draw({ language, view }), language).toContain(skipped);
			expect(draw({ language }), language).not.toContain('class="skipped');
		}
	});
});

describe('the spin’s wheel', () => {
	/** The wheel's slices, as drawn. */
	const slicesIn = (html: string): number => html.match(/<path d="M0,0 L/g)?.length ?? 0;

	it('has a slice for each game it turns through, the pick’s added where the pool lacks it', () => {
		expect(slicesIn(draw())).toBe(SPIN.pool.length);
		expect(slicesIn(draw({ view: { ...SPIN, pool: ['impostor', 'rate'], next: 'quiz' } }))).toBe(3);
	});

	it('rests with the pick’s slice under the pointer', () => {
		const wheel = wheelOf(SPIN.pool, SPIN.next);
		for (const elapsed of [TURNING, LANDED])
			expect(draw({ elapsed })).toContain(`transform: rotate(${turnAt(wheel, FLIPS)}deg)`);
	});

	it('shows it turning only while it turns on this screen', () => {
		const turning = `d="${ARCS[0]}"`;
		expect(draw({ elapsed: TURNING })).toContain(turning);
		expect(draw()).not.toContain(turning);
		expect(draw({ elapsed: TURNING, still: true })).not.toContain(turning);
	});

	it('keeps the hub and the pointer over the turning wheel, as it turns, landed and with less motion', () => {
		// The turning wheel always carries its turn, so it paints over the boxes after it that aren't
		// positioned. How they paint takes a browser's: the test checks what lifts them over it.
		const css = compile(wheelSource, { filename: 'Wheel.svelte', css: 'external' }).css?.code ?? '';
		expect(css).toMatch(/\.over\.svelte-[\w-]+\s*\{[^}]*position: relative;[^}]*z-index: 1;/);
		for (const html of [
			draw({ elapsed: TURNING }),
			draw(),
			draw({ elapsed: TURNING, still: true }),
		]) {
			const top = html
				.match(/<svg[\s\S]*?<\/svg>/g)
				?.find((layer) => layer.includes(`d="${POINTER}"`));
			expect(top).toMatch(/^<svg class="over[\s"]/);
		}
	});
});
