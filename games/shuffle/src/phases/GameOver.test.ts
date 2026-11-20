// The match's podium drawn to HTML, on game-kit's end, in English and Spanish: the podium of the best
// three who scored, who won and how a tie at the top was settled, everyone with their place, match
// points and rounds won, equal totals by more rounds won, the rounds played, when the room goes back
// to the lobby, and the host's way back now. Every place, point, round won and winner on it is the
// view's.
import type { GameSnapshot, GameTranslate, OtherGames } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	gamesOf,
	kit,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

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

/** The podium as Beto sees it, with whatever `change` makes of its view. */
const over = (change: object = {}, language: Language = 'en'): string =>
	draw(snapshotOf('game_over', { view: { ...VIEWS.game_over, ...change } }), language);

const said = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Each row of the ranking, as it reads, what screen readers skip left out. */
function rowsOf(html: string): string[] {
	const found = /<ol class="rows[^"]*"[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1];
	return [...(found ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => {
		let shown = row ?? '';
		for (let before = ''; before !== shown;) {
			before = shown;
			shown = shown.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '');
		}
		return said(shown);
	});
}

/** The podium's steps as they read, second, first and third: name, points and place. */
const stepsOf = (html: string): string[] =>
	[...html.matchAll(/<div class="stand[^"]*">([\s\S]*?)<\/span>\s*<\/div>/g)].map(([, step]) =>
		said(step ?? ''),
	);

const headlineOf = (html: string): string | undefined =>
	/<p class="headline[^"]*" role="status">([^<]*)<\/p>/.exec(html)?.[1];

const detailOf = (html: string): string | undefined =>
	/<p class="detail[^"]*">([^<]*)<\/p>/.exec(html)?.[1];

/** The rounds played, each by its game, as their chips read, in their order. */
const playedOf = (html: string): string[] => {
	const list = /<ul class="played[^"]*">([\s\S]*?)<\/ul>/.exec(html)?.[1] ?? '';
	return [...list.matchAll(/<li class="round[^"]*">([^<]*)<\/li>/g)].map(([, game]) => game ?? '');
};

/** "12 pts", in the language of `texts`. */
const pts = (count: number, texts: GameTranslate<typeof en> = t): string =>
	texts('points', { count });

/** "no rounds won", "1 round won", "4 rounds won", in the language of `texts`. */
const won = (count: number, texts: GameTranslate<typeof en> = t): string =>
	count === 0
		? texts('over.roundsWonNone')
		: count === 1
			? texts('over.roundsWonOne')
			: texts('over.roundsWon', { count });

const you = (name: string): string => kit('kit.you', { name });

/** A tie at the top between Ana and Beto, settled as `tiebreak` says. */
const tied = (winners: readonly string[], tiebreak: string, wins = { [ANA]: 2, [BETO]: 3 }) => ({
	scores: { ...VIEWS.game_over.scores, [ANA]: 41, [BETO]: 41 },
	wins: { ...VIEWS.game_over.wins, ...wins },
	winners,
	tiebreak,
});

describe('the match’s podium', () => {
	it('stands the top three on the podium, in match points, and names who won, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			const html = over({}, language);
			expect(stepsOf(html), language).toEqual([
				`Beto ${pts(38, texts)} 2`,
				`Ana ${pts(41, texts)} 1`,
				`Caro ${pts(21, texts)} 3`,
			]);
			expect(headlineOf(html), language).toBe(texts('over.wonOne', { names: 'Ana' }));
			expect(detailOf(html), language).toBeUndefined();
		}
		expect(headlineOf(over({}, 'es'))).toBe(es['over.wonOne'].replace('{names}', 'Ana'));
	});

	it('ranks everyone with their place, match points and rounds won, as the view counts them', () => {
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			expect(rowsOf(over({}, language)), language).toEqual([
				`1. Ana ${won(2, texts)} ${pts(41, texts)}`,
				`2. ${you('Beto')} ${won(2, texts)} ${pts(38, texts)}`,
				`3. Caro ${won(1, texts)} ${pts(21, texts)}`,
				`4. Dani ${won(0, texts)} ${pts(9, texts)}`,
			]);
		}
		expect(rowsOf(over({}, 'es'))).toEqual([
			`1. Ana ${es['over.roundsWon'].replace('{count}', '2')} ${es.points.replace('{count}', '41')}`,
			`2. ${you('Beto')} ${es['over.roundsWon'].replace('{count}', '2')} ${es.points.replace('{count}', '38')}`,
			`3. Caro ${es['over.roundsWonOne']} ${es.points.replace('{count}', '21')}`,
			`4. Dani ${es['over.roundsWonNone']} ${es.points.replace('{count}', '9')}`,
		]);
	});

	it('orders equal totals by more rounds won, sharing their place, as the production client', () => {
		const view = {
			scores: { [ANA]: 41, [BETO]: 20, [CARO]: 20, [DANI]: 20 },
			wins: { [ANA]: 3, [BETO]: 0, [CARO]: 1, [DANI]: 1 },
		};
		const html = over(view);
		expect(rowsOf(html)).toEqual([
			`1. Ana ${won(3)} ${pts(41)}`,
			`2. Caro ${won(1)} ${pts(20)}`,
			`2. Dani ${won(1)} ${pts(20)}`,
			`2. ${you('Beto')} ${won(0)} ${pts(20)}`,
		]);
		expect(stepsOf(html)).toEqual([`Caro ${pts(20)} 2`, `Ana ${pts(41)} 1`, `Dani ${pts(20)} 2`]);
	});

	it('says a tie at the top went to most rounds won, the winner alone first, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			const html = over(tied([BETO], 'stage_wins'), language);
			expect(headlineOf(html), language).toBe(texts('over.wonOne', { names: 'Beto' }));
			expect(detailOf(html), language).toBe(texts('over.tiebreak'));
			expect(rowsOf(html).slice(0, 2), language).toEqual([
				`1. ${you('Beto')} ${won(3, texts)} ${pts(41, texts)}`,
				`2. Ana ${won(2, texts)} ${pts(41, texts)}`,
			]);
			expect(stepsOf(html), language).toEqual([
				`Ana ${pts(41, texts)} 2`,
				`Beto ${pts(41, texts)} 1`,
				`Caro ${pts(21, texts)} 3`,
			]);
		}
		expect(detailOf(over(tied([BETO], 'stage_wins'), 'es'))).toBe(es['over.tiebreak']);
	});

	it('says a tie at the top is a shared victory, naming everyone who won, in each language', () => {
		const shared = tied([ANA, BETO], 'shared', { [ANA]: 2, [BETO]: 2 });
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			const html = over(shared, language);
			const names = `Ana ${texts('and')} Beto`;
			expect(headlineOf(html), language).toBe(texts('over.wonMany', { names }));
			expect(detailOf(html), language).toBe(texts('over.shared'));
			expect(rowsOf(html).slice(0, 3), language).toEqual([
				`1. Ana ${won(2, texts)} ${pts(41, texts)}`,
				`1. ${you('Beto')} ${won(2, texts)} ${pts(41, texts)}`,
				`3. Caro ${won(1, texts)} ${pts(21, texts)}`,
			]);
		}
		expect(headlineOf(over(shared, 'es'))).toBe(
			es['over.wonMany'].replace('{names}', `Ana ${es.and} Beto`),
		);
	});

	it('says a match ended for too few players, without a number or tiebreak, over the podium of whoever scored', () => {
		const view = { ...tied([BETO], 'stage_wins'), endReason: 'not_enough_players' };
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			const html = over(view, language);
			expect(headlineOf(html), language).toBe(kit('kit.notEnough'));
			expect(detailOf(html), language).toBeUndefined();
			expect(stepsOf(html), language).toEqual([
				`Ana ${pts(41, texts)} 2`,
				`Beto ${pts(41, texts)} 1`,
				`Caro ${pts(21, texts)} 3`,
			]);
			// Everyone still with their place, points and rounds won, as the view counts them.
			expect(rowsOf(html)[0], language).toBe(
				`1. ${you('Beto')} ${won(3, texts)} ${pts(41, texts)}`,
			);
		}
	});

	it('says nobody won where the server names no one, rather than “ wins!”, with no podium of zeros', () => {
		const html = over({ scores: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 }, winners: [] });
		expect(headlineOf(html)).toBeUndefined();
		expect(html).not.toContain(t('over.wonOne', { names: '' }));
		expect(html).not.toContain('class="podium');
	});

	it('names the audience’s seat “The audience”, ranked after the players once it scored, with its rounds won', () => {
		const view = {
			scores: { ...VIEWS.game_over.scores, [AUDIENCE_SEAT]: 21 },
			wins: { ...VIEWS.game_over.wins, [AUDIENCE_SEAT]: 1 },
		};
		const rows = rowsOf(over(view));
		expect(rows).toHaveLength(5);
		// Level with Caro on points and rounds won: after her, the players first.
		expect(rows.slice(2, 4)).toEqual([
			`3. Caro ${won(1)} ${pts(21)}`,
			`3. ${kit('scoreboard.audience')} ${won(1)} ${pts(21)}`,
		]);
		const first = over({
			scores: { ...VIEWS.game_over.scores, [AUDIENCE_SEAT]: 50 },
			wins: { ...VIEWS.game_over.wins, [AUDIENCE_SEAT]: 4 },
			winners: [AUDIENCE_SEAT],
		});
		expect(headlineOf(first)).toBe(t('over.wonOne', { names: kit('scoreboard.audience') }));
		expect(rowsOf(first)[0]).toBe(`1. ${kit('scoreboard.audience')} ${won(4)} ${pts(50)}`);
		// Not before it scored: it played no round.
		expect(rowsOf(over()).join()).not.toContain(kit('scoreboard.audience'));
	});

	it('lists every round played by its game, “a game” for one this version doesn’t have, in each language', () => {
		const history = [
			...VIEWS.game_over.history.slice(0, 2),
			{ ...VIEWS.game_over.history[2], game: 'a_newer_game' },
		];
		for (const language of ['en', 'es'] as const) {
			const texts = LANGUAGES[language];
			const games = gamesOf(language);
			expect(playedOf(over({}, language)), language).toEqual(
				VIEWS.game_over.history.map(({ game }) => games.name(game)),
			);
			expect(playedOf(over({ history }, language)), language).toEqual([
				games.name('rate'),
				games.name('quiz'),
				texts('unknownGame'),
			]);
		}
		// A match that ended before any round finished has none to list.
		expect(over({ history: [], endReason: 'not_enough_players' })).not.toContain('class="played');
	});

	it('says when the room goes back to the lobby, by the phase’s deadline', () => {
		expect(draw(snapshotOf('game_over', { deadline: 17_000 }))).toContain(
			kit('kit.lobbyIn', { seconds: 17 }),
		);
		expect(draw(snapshotOf('game_over', { deadline: null }))).not.toContain('kit.lobbyIn');
	});

	it('gives the host “Back to the lobby”, and no one else', () => {
		const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		expect(draw(snapshotOf('game_over', { you: ANA }))).toMatch(back);
		expect(draw(snapshotOf('game_over'))).not.toMatch(back);
		expect(draw(snapshotOf('game_over', { you: ZOE }))).not.toMatch(back);
		expect(draw(snapshotOf('game_over', { you: ANA, live: false }))).toMatch(
			new RegExp(`<button[^>]*disabled[^>]*>\\s*${kit('kit.toLobby')}`),
		);
	});

	it('ranks only the match’s players, as one who watches sees it too', () => {
		const html = draw(snapshotOf('game_over', { you: ZOE }));
		expect(rowsOf(html).map((row) => row.split(' ')[1])).toEqual(['Ana', 'Beto', 'Caro', 'Dani']);
		// Dani left: the view keeps her points and rounds won, the ranking leaves her out.
		expect(rowsOf(over({ players: [ANA, BETO, CARO] })).join()).not.toContain('Dani');
	});
});

describe('the audience’s top', () => {
	const TOP = [{ id: 'p-zoe', name: 'Zoe', points: 120 }];
	/** The game's end, with the room's audience whose top is `top`. */
	const withTop = (top: typeof TOP): GameSnapshot => ({
		...snapshotOf('game_over'),
		crowd: { count: 2, top, last: null },
	});

	it('shows under the game’s end where it has anyone, after the ranking', () => {
		const html = draw(withTop(TOP));
		expect(html).toMatch(/<div class="audience[^"]*">[\s\S]*?>Zoe<[\s\S]*?>120</);
		expect(html.indexOf('class="rows')).toBeLessThan(html.indexOf('class="audience'));
	});

	it('shows nothing where it has nobody, or where the screen knows nothing of the audience', () => {
		expect(draw(withTop([]))).not.toContain('class="audience');
		expect(draw(snapshotOf('game_over'))).not.toContain('class="audience');
	});
});
