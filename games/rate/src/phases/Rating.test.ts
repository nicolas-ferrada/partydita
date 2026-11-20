// The rating drawn to HTML through the game's screen, in English and Spanish, as the production
// client lays it out: which but of how many, the card with the but, then the help line and the
// numbers, the player's own but's panel, or the line for one who watches, and how many of those who
// may guess it did, as the view counts them.
import type { GameSnapshot } from '@partydita/game-kit';
import { AUDIENCE_SEAT, RATE_GUESS_POINTS } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	CARO,
	contextOf,
	DANI,
	NUMBER,
	PRIVATE,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };
type Language = keyof typeof LANGUAGES;

/** The screen's HTML in `language`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: Language = 'en'): string =>
	render(Game, { props: { context: contextOf(room, LANGUAGES[language]) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** Beto's screen as the second but is guessed, with his own view of it unless told otherwise. */
const at = (extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf('rating', { own: PRIVATE.rating(), ...extra });

const escaped = (text: string): string =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * The phase's own line of how many guessed, as a phone shows it, or nothing: a computer's table's
 * row says it too.
 */
const countOf = (html: string): string =>
	/<p class="count[^"]*">\s*([^<]*?)\s*<\/p>/.exec(html)?.[1] ?? '';

/** Each number's button, in the order drawn, and whether it shows as picked. */
const numbersOf = (html: string): { value: number; pressed: boolean }[] =>
	[
		...html.matchAll(
			/<button[^>]*class="guess[^"]*"[^>]*>(\d+)(?:<span class="ring[^>]*><\/span>)?<\/button>/g,
		),
	].map(([whole, value]) => ({
		value: Number(value),
		pressed: whole.includes('aria-pressed="true"'),
	}));

describe('the rating', () => {
	it('says which but of how many, over the card with the round’s line and the but, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(at(), language as Language);
			expect(html, language).toContain(t('butOf', { n: 2, total: 4 }));
			expect(html, language).toContain(escaped(VIEWS.rating.prompt));
			expect(html, language).toContain(VIEWS.rating.current.text);
			expect(html.indexOf(t('butOf', { n: 2, total: 4 })), language).toBeLessThan(
				html.indexOf(VIEWS.rating.current.text),
			);
		}
	});

	it('offers the numbers from 1 to 10, under the help line with the points the API documents', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(at(), language as Language);
			expect(html, language).toContain(escaped(t('rating.help', RATE_GUESS_POINTS)));
			expect(
				numbersOf(html).map(({ value }) => value),
				language,
			).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
		}
		expect(LANGUAGES.en('rating.help', RATE_GUESS_POINTS)).toBe(
			'What was their number? Exact: +3 · 1 off: +2 · 2 off: +1',
		);
		expect(LANGUAGES.es('rating.help', RATE_GUESS_POINTS)).toBe(
			es['rating.help'].replace('{exact}', '3').replace('{oneAway}', '2').replace('{twoAway}', '1'),
		);
	});

	it('shows the guess the room holds as picked, and none before one', () => {
		const picked = numbersOf(draw(at())).filter(({ pressed }) => pressed);
		expect(picked).toEqual([{ value: 8, pressed: true }]);
		const none = draw(at({ own: { ...PRIVATE.rating(), rating: null } }));
		expect(numbersOf(none).filter(({ pressed }) => pressed)).toEqual([]);
		expect(numbersOf(none)).toHaveLength(10);
	});

	it('dims the numbers while the room opens again', () => {
		expect(draw(at())).not.toMatch(/class="guess[^"]*"[^>]*disabled/);
		const reopening = numbersOf(draw(at({ live: false })));
		expect(reopening).toHaveLength(10);
		expect(draw(at({ live: false }))).toMatch(/class="guess[^"]*"[^>]*disabled/);
	});

	it('tells the author it’s their but, with their number, and offers them nothing to pick', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			const html = draw(
				at({ own: { ...PRIVATE.rating(), own: true, rating: null } }),
				language as Language,
			);
			expect(html, language).toContain(escaped(t('rating.own', { number: NUMBER })));
			expect(numbersOf(html), language).toEqual([]);
			expect(html, language).not.toContain(escaped(t('rating.help', RATE_GUESS_POINTS)));
		}
		expect(LANGUAGES.en('rating.own', { number: 7 })).toBe(
			'It’s your but (your number: 7): let’s see if they read you…',
		);
		expect(LANGUAGES.es('rating.own', { number: 7 })).toBe(
			es['rating.own'].replace('{number}', '7'),
		);
	});

	it('follows the player’s own view only for the but on screen', () => {
		// The last but's, the player's own, as the next comes: neither its panel nor the numbers.
		const last = draw(at({ own: { ...PRIVATE.rating(0), own: true, rating: null } }));
		expect(last).not.toContain(escaped(LANGUAGES.en('rating.own', { number: NUMBER })));
		expect(numbersOf(last)).toEqual([]);
		// The last but's, someone else's, guessed 8: no numbers, so no guess of that but.
		expect(numbersOf(draw(at({ own: PRIVATE.rating(0) })))).toEqual([]);
		// The writing's, as the rating starts.
		expect(numbersOf(draw(at({ own: PRIVATE.writing() })))).toEqual([]);
	});

	it('tells one who watches, or has no number, that they play from the next round, with nothing to pick', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			for (const room of [
				at({ you: ZOE, own: null }),
				at({ own: PRIVATE.spectator() }),
				at({ own: { ...PRIVATE.rating(), target: null, rating: null } }),
			]) {
				const html = draw(room, language as Language);
				expect(html, language).toContain(escaped(t('watching')));
				expect(numbersOf(html), language).toEqual([]);
				expect(html, language).not.toContain(escaped(t('rating.help', RATE_GUESS_POINTS)));
				expect(countOf(html), language).toBe(t('rating.count', { guessed: 1, guessers: 3 }));
			}
		}
		expect(draw(at())).not.toContain(escaped(LANGUAGES.en('watching')));
	});

	it('counts who guessed out of who may, as the view says it, in each language', () => {
		for (const [language, t] of Object.entries(LANGUAGES)) {
			expect(countOf(draw(at(), language as Language)), language).toBe(
				t('rating.count', { guessed: 1, guessers: 3 }),
			);
		}
		expect(LANGUAGES.en('rating.count', { guessed: 1, guessers: 3 })).toBe('1 of 3 have guessed');
		expect(LANGUAGES.es('rating.count', { guessed: 1, guessers: 3 })).toBe(
			es['rating.count'].replace('{guessed}', '1').replace('{guessers}', '3'),
		);
	});

	it('never counts who guessed again, from the faces or those seated', () => {
		// Dani stepped away after guessing, and the audience's seat guessed too: the view counts
		// neither, nor Dani among who may.
		const view = { ...VIEWS.rating, raters: [CARO, DANI, AUDIENCE_SEAT], guessers: 2, guessed: 1 };
		const html = draw(at({ view }));
		expect(countOf(html)).toBe(LANGUAGES.en('rating.count', { guessed: 1, guessers: 2 }));
		// Dani came back, and the server sent a fresh view.
		const back = { ...view, guessers: 3, guessed: 2 };
		expect(countOf(draw(at({ view: back })))).toBe(
			LANGUAGES.en('rating.count', { guessed: 2, guessers: 3 }),
		);
	});
});
