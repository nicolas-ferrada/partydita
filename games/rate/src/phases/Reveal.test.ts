// A but's reveal drawn to HTML, in English and Spanish, as the production client lays it out: which
// of the round's buts it is, the card, its number, the table's average in the language's own number
// format or that nobody guessed, its author with what it gave them, and everyone's guess as a tile,
// the closest first. Every number on it is the view's.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type RatedBut } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, contextOf, DANI, kit, PRIVATE, snapshotOf, VIEWS } from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

/**
 * The game's texts in `locale` as the app fills them in: a number the language's way, as "4,7" in
 * Spanish, and a whole one without decimals.
 */
function translatorIn(
	texts: Readonly<Record<keyof typeof en, string>>,
	locale: 'en' | 'es',
): GameTranslate<typeof en> {
	const numbers = new Intl.NumberFormat(locale);
	return ((key: keyof typeof en, params?: Readonly<Record<string, string | number>>) =>
		texts[key].replace(/\{(\w+)\}/g, (whole, name: string) => {
			const value = params?.[name];
			if (value === undefined) return whole;
			return typeof value === 'number' ? numbers.format(value) : value;
		})) as GameTranslate<typeof en>;
}

const LANGUAGES = { en: translatorIn(en, 'en'), es: translatorIn(es, 'es') } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** The but on screen in the fixtures: the round's second, Ana's. */
const ON_SCREEN = VIEWS.reveal.current;

/** Beto's screen on the reveal of the fixtures' second but, changed by `extra`. */
const revealing = (
	extra: Partial<RatedBut> = {},
	view: object = {},
	room: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot =>
	snapshotOf('reveal', {
		view: {
			...VIEWS.reveal,
			rated: VIEWS.reveal.rated.map((but) =>
				but.id === ON_SCREEN.id ? { ...but, ...extra } : but,
			),
			...view,
		},
		own: PRIVATE.reveal(),
		...room,
	});

/** A tile of the guesses, as it reads: who, their guess, and what it scored, if anything. */
interface Tile {
	readonly name: string;
	readonly guess: string;
	readonly gain: string;
	readonly mine: boolean;
}

/** Each guess's tile, in the order they show. */
function tilesOf(html: string): Tile[] {
	const list = /<ul class="guesses[^"]*">([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? '';
	const part = (tile: string, name: string): string =>
		new RegExp(`<span class="${name} [^"]*">([^<]*)</span>`).exec(tile)?.[1] ?? '?';
	return [...list.matchAll(/<li class="([^"]*)">([\s\S]*?)<\/li>/g)].map(([, classes, tile]) => ({
		name: part(tile ?? '', 'name'),
		guess: part(tile ?? '', 'guess'),
		gain: part(tile ?? '', 'gain'),
		mine: (classes ?? '').split(' ').includes('mine'),
	}));
}

/** The number revealed. */
const targetOf = (html: string): string | undefined =>
	/<p class="target [^"]*">([^<]*)<\/p>/.exec(html)?.[1];

/** The author's line: who wrote it, and what it gave them, if anything. */
const authorOf = (html: string): string =>
	(/<p class="author [^"]*">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '')
		.replace(/<span class="face[\s\S]*?<\/span><\/span>/, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

const gained = (points: number): string => kit('kit.gained', { points });

describe('the reveal', () => {
	it('shows every number as the view has it, whatever the scoring would give', () => {
		const html = draw(
			revealing(
				{
					id: 4,
					by: BETO,
					target: 4,
					average: 6.2,
					writer: 1,
					guesses: { [ANA]: 4, [CARO]: 10, [DANI]: 3 },
					points: { [ANA]: 5, [CARO]: 0, [DANI]: 7 },
				},
				{ index: 4, total: 9, current: { id: 4, text: ON_SCREEN.text } },
			),
		);
		expect(html).toContain(t('butOf', { n: 5, total: 9 }));
		expect(targetOf(html)).toBe('4');
		expect(html).toContain(t('reveal.average', { average: 6.2 }));
		expect(authorOf(html)).toBe(`${t('reveal.writtenBy', { name: 'Beto' })} ${gained(1)}`);
		expect(tilesOf(html)).toEqual([
			{ name: 'Ana', guess: '4', gain: gained(5), mine: false },
			{ name: 'Dani', guess: '3', gain: gained(7), mine: false },
			{ name: 'Caro', guess: '10', gain: '', mine: false },
		]);
	});

	it('shows the next view’s numbers as they come', () => {
		const first = draw(revealing());
		expect(targetOf(first)).toBe('9');
		expect(first).toContain(t('reveal.average', { average: 7.7 }));
		expect(authorOf(first)).toBe(`${t('reveal.writtenBy', { name: 'Ana' })} ${gained(2)}`);
		const next = draw(
			revealing({
				target: 1,
				average: 2.5,
				writer: 0,
				guesses: { [BETO]: 1, [CARO]: 4 },
				points: { [BETO]: 3 },
			}),
		);
		expect(targetOf(next)).toBe('1');
		expect(next).toContain(t('reveal.average', { average: 2.5 }));
		expect(authorOf(next)).toBe(t('reveal.writtenBy', { name: 'Ana' }));
		expect(tilesOf(next).map(({ guess, gain }) => [guess, gain])).toEqual([
			['1', gained(3)],
			['4', ''],
		]);
	});

	it('puts the closest guesses first, those as close in the room’s order', () => {
		const html = draw(
			revealing({
				target: 6,
				guesses: { [DANI]: 7, [CARO]: 2, [BETO]: 5, [AUDIENCE_SEAT]: 6 },
			}),
		);
		expect(tilesOf(html).map(({ name }) => name)).toEqual([
			kit('scoreboard.audience'),
			t('you'),
			'Dani',
			'Caro',
		]);
	});

	it('writes the average the language’s way, a whole one without decimals', () => {
		const cases = [
			{ average: 4.7, en: '4.7', es: '4,7' },
			{ average: 3, en: '3', es: '3' },
			{ average: 10, en: '10', es: '10' },
		];
		for (const { average, ...written } of cases) {
			for (const [language, texts] of Object.entries(LANGUAGES)) {
				const html = draw(revealing({ average }), texts);
				const said = written[language as keyof typeof written];
				expect(html, `${language} ${average}`).toContain(
					texts('reveal.average', { average: said }),
				);
			}
		}
		expect(draw(revealing({ average: 3 }), LANGUAGES.es)).not.toContain(
			LANGUAGES.es('reveal.average', { average: '3,0' }),
		);
		expect(draw(revealing({ average: 3 }))).not.toContain(t('reveal.average', { average: '3.0' }));
	});

	it('says nobody guessed, with no tiles, when nobody did', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(revealing({ guesses: {}, points: {}, average: null, writer: 0 }), texts);
			expect(html, language).toContain(texts('reveal.nobody'));
			// The average's words, up to its number.
			const average = { en, es }[language as keyof typeof LANGUAGES]['reveal.average'];
			expect(html, language).not.toContain(average.split('{average}')[0]);
			expect(tilesOf(html), language).toEqual([]);
			expect(authorOf(html), language).toBe(texts('reveal.writtenBy', { name: 'Ana' }));
		}
	});

	it('names the player’s own guess “you”, in each language, on a tile of its own', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const mine = tilesOf(draw(revealing(), texts)).filter((tile) => tile.mine);
			expect(mine, language).toEqual([
				{ name: texts('you'), guess: '8', gain: gained(2), mine: true },
			]);
		}
	});

	it('names the author by name even when it’s the player', () => {
		expect(authorOf(draw(revealing({ by: BETO, writer: 0 })))).toBe(
			t('reveal.writtenBy', { name: 'Beto' }),
		);
	});

	it('names one who left, and the audience’s seat, as such', () => {
		const html = draw(
			revealing({
				by: 'p-gone',
				guesses: { 'p-left': 9, [AUDIENCE_SEAT]: 8 },
				points: { 'p-left': 3, [AUDIENCE_SEAT]: 2 },
			}),
		);
		expect(authorOf(html)).toBe(
			`${t('reveal.writtenBy', { name: kit('scoreboard.gone') })} ${gained(2)}`,
		);
		expect(tilesOf(html).map(({ name }) => name)).toEqual([
			kit('scoreboard.gone'),
			kit('scoreboard.audience'),
		]);
	});

	it('says which but it is, its number and who wrote it, in Spanish', () => {
		const html = draw(revealing(), LANGUAGES.es);
		expect(html).toContain(LANGUAGES.es('butOf', { n: 2, total: 4 }));
		expect(html).toContain(`>${es['reveal.wasA']}</p>`);
		// The average as Spanish writes it, whatever the screen hands the texts.
		expect(html).toContain(es['reveal.average'].replace('{average}', '7,7'));
		expect(authorOf(html)).toBe(
			`${LANGUAGES.es('reveal.writtenBy', { name: 'Ana' })} ${gained(2)}`,
		);
	});

	it('shows the card with the round’s line and the but', () => {
		const html = draw(revealing());
		expect(html).toContain(VIEWS.reveal.prompt);
		expect(html).toContain(ON_SCREEN.text);
	});

	it('shows eleven tiles with twelve at the table, one for each guess', () => {
		const players = Array.from({ length: 12 }, (_, i) => `p-${i}`);
		const [author = ANA, ...others] = players;
		const guesses = Object.fromEntries(others.map((id, i) => [id, (i % 10) + 1]));
		const html = draw(revealing({ by: author, guesses, points: {} }, { players }));
		expect(tilesOf(html)).toHaveLength(11);
	});
});
