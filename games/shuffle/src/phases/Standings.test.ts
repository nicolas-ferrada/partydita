// The standings drawn to HTML, as the production client's, in English and Spanish: the round just
// played and the points by place, from the API's documented points; everyone in the match ranked by
// match points from where they stood before the round, each with their place in it, what it gave
// them or that it gave them nothing, and their total; the audience's seat after the players once it
// scored. Every place, point and total on it is the view's. Each row is a group's row tall, as
// game-kit gives the theme's, and slides by it, with a line between each two.
import type { GameSnapshot, OtherGames } from '@partydita/game-kit';
import { AUDIENCE_SEAT, SHUFFLE_PLACE_POINTS, type ShufflePhaseViews } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	gamesOf,
	kit,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import Standings from './Standings.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

// A group's row at a height other than the theme's today, as a change to the theme would give it,
// which the rows follow with no other edit.
const { ROW } = vi.hoisted(() => ({ ROW: 61 }));
vi.mock('@partydita/game-kit', async (original) => {
	const kit = await original<typeof import('@partydita/game-kit')>();
	return { ...kit, SIZES: { ...kit.SIZES, row: ROW } };
});

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
type Language = keyof typeof LANGUAGES;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: Language = 'en', games?: OtherGames): string =>
	render(Game, {
		props: {
			context: contextOf(room, LANGUAGES[language], { games: games ?? gamesOf(language) }),
		},
	}).body.replace(/<!--.*?-->/g, '');

/** The standings as Beto sees them, with whatever `change` makes of their view. */
const standings = (change: object = {}, language: Language = 'en', you = BETO): string =>
	draw(snapshotOf('standings', { you, view: { ...VIEWS.standings, ...change } }), language);

const said = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Each row of the ranking, as it reads, what screen readers skip left out. */
function rowsOf(html: string): string[] {
	const found = /<ol class="ranked[^"]*"[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1];
	return [...(found ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => {
		let shown = row ?? '';
		for (let before = ''; before !== shown;) {
			before = shown;
			shown = shown.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '');
		}
		return said(shown);
	});
}

/**
 * Where each row is drawn, from the top, in rows, in the order of the rows, where they're a group's
 * row tall; none otherwise.
 */
const offsetsOf = (html: string): number[] =>
	html.includes(`--ranked-row: ${ROW}px;`)
		? [...html.matchAll(/style="--ranked-one: (\d+);/g)].map(([, at]) => Number(at))
		: [];

const titleOf = (html: string): string | undefined =>
	/<h3 class="title[^"]*">([^<]*)<\/h3>/.exec(html)?.[1];

const byPlaceOf = (html: string): string | undefined =>
	/<p class="by-place[^"]*">([^<]*)<\/p>/.exec(html)?.[1];

const you = (name: string): string => kit('kit.you', { name });
const won = (points: number): string => kit('kit.gained', { points });

/** The round just played: Ana second, Beto first, Caro third, Dani nowhere. */
const ROUND = {
	game: 'quiz',
	places: { [ANA]: 2, [BETO]: 1, [CARO]: 3, [DANI]: null },
	points: { [ANA]: 7, [BETO]: 10, [CARO]: 5, [DANI]: 0 },
	double: false,
};

describe('the standings', () => {
	it('name the round just played, by its game, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			expect(titleOf(standings({}, language)), language).toBe(
				texts('roundResult', { n: 2, game: gamesOf(language).name('quiz') ?? '' }),
			);
		}
	});

	it('come after a round of ¡Cambio!, which has no podium of its own: its places and points as the view gives them', () => {
		// Its scores were each one's microgames made, then their points: Beto made the most, Ana and
		// Caro as many as each other with as many points, and Dani none, which places nowhere.
		const cambio = {
			game: 'cambio',
			places: { [ANA]: 2, [BETO]: 1, [CARO]: 2, [DANI]: null },
			points: { [ANA]: 7, [BETO]: 10, [CARO]: 7, [DANI]: 0 },
			double: false,
		};
		const view = {
			scores: { [ANA]: 17, [BETO]: 17, [CARO]: 7, [DANI]: 0 },
			history: [VIEWS.standings.history[0], cambio],
		};
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			const html = standings(view, language);
			expect(titleOf(html), language).toBe(
				texts('roundResult', { n: 2, game: gamesOf(language).name('cambio') ?? '' }),
			);
			expect(rowsOf(html), language).toEqual([
				// Each total from where it stood before the round, which counts up to the view's.
				`${texts('place', { n: 2 })} Ana ${won(7)} ${texts('points', { count: 10 })}`,
				`${texts('place', { n: 1 })} ${you('Beto')} ${won(10)} ${texts('points', { count: 7 })}`,
				`${texts('place', { n: 2 })} Caro ${won(7)} ${texts('points', { count: 0 })}`,
				`Dani ${texts('noPoints')} ${texts('points', { count: 0 })}`,
			]);
		}
	});

	it('name a round of a game this version doesn’t have “a game”, in each language', () => {
		const history = [VIEWS.standings.history[0], { ...ROUND, game: 'a_newer_game' }];
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			expect(titleOf(standings({ history }, language)), language).toBe(
				texts('roundResult', { n: 2, game: texts('unknownGame') }),
			);
		}
	});

	it('say the points by place from the API’s documented points, never written into the text', () => {
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			const line = byPlaceOf(standings({}, language));
			expect(line, language).toBe(texts('byPlace', { points: SHUFFLE_PLACE_POINTS.join(' · ') }));
			expect(line, language).toContain(SHUFFLE_PLACE_POINTS.join(' · '));
		}
		expect(en.byPlace).not.toMatch(/\d/);
		expect(es.byPlace).not.toMatch(/\d/);
	});

	it('rank everyone from where they stood before the round, with their place in it and what it gave them', () => {
		const view = {
			scores: { [ANA]: 17, [BETO]: 17, [CARO]: 5, [DANI]: 0 },
			history: [VIEWS.standings.history[0], ROUND],
		};
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			const html = standings(view, language);
			// Drawn in the room's order as they stood before the round, the server's totals less what
			// the round gave them, each moved to its place there, from which the ranking slides.
			expect(rowsOf(html), language).toEqual([
				`${texts('place', { n: 2 })} Ana ${won(7)} ${texts('points', { count: 10 })}`,
				`${texts('place', { n: 1 })} ${you('Beto')} ${won(10)} ${texts('points', { count: 7 })}`,
				`${texts('place', { n: 3 })} Caro ${won(5)} ${texts('points', { count: 0 })}`,
				`Dani ${texts('noPoints')} ${texts('points', { count: 0 })}`,
			]);
			expect(offsetsOf(html), language).toEqual([0, 1, 2, 3]);
		}
		expect(rowsOf(standings(view, 'es'))[0]).toBe(
			`${es.place.replace('{n}', '2')} Ana ${won(7)} ${es.points.replace('{count}', '10')}`,
		);
		expect(rowsOf(standings(view, 'es'))[3]).toBe(
			`Dani ${es.noPoints} ${es.points.replace('{count}', '0')}`,
		);
	});

	it('slide from the order before the round, the server’s totals less what it gave', () => {
		// Beto and Caro shared the round's first place; Ana and Dani placed nowhere.
		const view = {
			scores: { [ANA]: 10, [BETO]: 17, [CARO]: 10, [DANI]: 12 },
			history: [
				VIEWS.standings.history[0],
				{
					...ROUND,
					places: { [ANA]: null, [BETO]: 1, [CARO]: 1, [DANI]: null },
					points: { [ANA]: 0, [BETO]: 10, [CARO]: 10, [DANI]: 0 },
				},
			],
		};
		const html = standings(view);
		// Before it: Dani 12, Ana 10, Beto 7, Caro 0, each row moved to that place.
		expect(rowsOf(html).map((row) => row.split(' ').at(-2))).toEqual(['10', '7', '0', '12']);
		expect(offsetsOf(html)).toEqual([1, 2, 3, 0]);
	});

	it('draw a line between each two rows, a row apart', () => {
		expect(standings()).toMatch(new RegExp(`<div class="ranked[^"]*" style="--row: ${ROW}px;">`));
	});

	it('never say “+0”, and mark the round’s points with no place blank', () => {
		const html = standings();
		expect(html).not.toContain(won(0));
		expect(rowsOf(html)[3]).toBe(`Dani ${t('noPoints')} ${t('points', { count: 0 })}`);
	});

	it('rank the audience’s seat after the players once it scored, named “The audience”', () => {
		const view = {
			scores: { ...VIEWS.standings.scores, [AUDIENCE_SEAT]: 5 },
			history: [
				VIEWS.standings.history[0],
				{
					...ROUND,
					places: { ...ROUND.places, [AUDIENCE_SEAT]: 3 },
					points: { ...ROUND.points, [AUDIENCE_SEAT]: 5 },
				},
			],
		};
		const rows = rowsOf(standings(view));
		expect(rows).toHaveLength(5);
		expect(rows[4]).toBe(
			`${t('place', { n: 3 })} ${kit('scoreboard.audience')} ${won(5)} ${t('points', { count: 0 })}`,
		);
		// Not before it scored: it played no round yet.
		expect(rowsOf(standings()).join()).not.toContain(kit('scoreboard.audience'));
	});

	it('rank only the match’s players, never one who watches until the next spin', () => {
		const rows = rowsOf(standings({}, 'en', ZOE));
		expect(rows.map((row) => row.split(' ').find((word) => /^[A-Z]/.test(word)))).toEqual([
			'Ana',
			'Beto',
			'Caro',
			'Dani',
		]);
		expect(rows.join()).not.toContain('Zoe');
		// Caro left: the view keeps her points, the ranking leaves her out.
		expect(rowsOf(standings({ players: [ANA, BETO, DANI] })).join()).not.toContain('Caro');
	});
});

describe('the standings after a round the player watched', () => {
	const drawn = (follow: { id: string; line: string } | null): string =>
		render(Standings, {
			props: {
				t,
				kit,
				view: VIEWS.standings as unknown as ShufflePhaseViews['standings'],
				game: 'Trivia night',
				seatOf: (id: string) => SEATS.find((seat) => seat.id === id),
				labelOf: (id: string) => id,
				points: (count: number) => `${count} pts`,
				follow,
			},
		}).body.replace(/<!--.*?-->/g, '');

	it('say how the one they followed did, by their face, under the title', () => {
		const html = drawn({ id: CARO, line: 'Caro came 2nd' });
		const line = /<p class="followed[^"]*">(.*?)<\/p>/s.exec(html)?.[1] ?? '';
		expect(said(line)).toBe('Caro came 2nd');
		expect(line).toContain('class="face');
		expect(html.indexOf('class="title')).toBeLessThan(html.indexOf('class="followed'));
	});

	it('say nothing of it where they followed nobody', () => {
		expect(drawn(null)).not.toContain('class="followed');
	});
});
