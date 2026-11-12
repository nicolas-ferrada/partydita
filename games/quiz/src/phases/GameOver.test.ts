// The game's end drawn to HTML, on game-kit's, in English and Spanish: the podium of the best three
// who scored, who won and how a tie at the top was settled, everyone with their place, points and
// right answers, equal totals by more right answers, the game's questions folded, when the room goes
// back to the lobby, and the host's way back now. Every number on it is the view's.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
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
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** The game's end as Beto sees it, with whatever `change` makes of its view. */
const over = (change: object = {}, texts: GameTranslate<typeof en> = t): string =>
	draw(snapshotOf('game_over', { view: { ...VIEWS.game_over, ...change } }), texts);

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

const pts = (count: number): string => t('points', { count });
const right = (count: number, total = 10): string => t('over.right', { right: count, total });

/** A tie at the top between Ana and Beto, settled as `tiebreak` says. */
const tied = (winners: readonly string[], tiebreak: string, rights = { [ANA]: 8, [BETO]: 9 }) => ({
	scores: { ...VIEWS.game_over.scores, [ANA]: 7420, [BETO]: 7420 },
	right: { ...VIEWS.game_over.right, ...rights },
	winners,
	tiebreak,
});

describe('the game’s end', () => {
	it('stands the top three on the podium, in pts, and names who won, in each language', () => {
		const html = over();
		expect(stepsOf(html)).toEqual([
			`Beto ${pts(6100)} 2`,
			`Ana ${pts(7420)} 1`,
			`Caro ${pts(3300)} 3`,
		]);
		expect(headlineOf(html)).toBe(t('over.wonOne', { names: 'Ana' }));
		expect(detailOf(html)).toBeUndefined();
		expect(headlineOf(over({}, LANGUAGES.es))).toBe('¡Ganó Ana!');
	});

	it('ranks everyone with their place, points and right answers, as the view counts them', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over({}, texts);
			const r = (count: number): string => texts('over.right', { right: count, total: 10 });
			const p = (count: number): string => texts('points', { count });
			expect(rowsOf(html), language).toEqual([
				`1. Ana ${r(8)} ${p(7420)}`,
				`2. ${kit('kit.you', { name: 'Beto' })} ${r(7)} ${p(6100)}`,
				`3. Caro ${r(4)} ${p(3300)}`,
				`4. Dani ${r(1)} ${p(900)}`,
			]);
		}
		expect(rowsOf(over({}, LANGUAGES.es))[0]).toBe('1. Ana 8/10 correctas 7420 pts');
	});

	it('counts the right answers out of the questions revealed, where the game ended early', () => {
		const history = VIEWS.game_over.history.slice(0, 3);
		const view = { history, endReason: 'not_enough_players', result: null };
		expect(rowsOf(over(view))[0]).toBe(`1. Ana ${right(8, 3)} ${pts(7420)}`);
	});

	it('orders equal totals by more right answers, sharing their place', () => {
		const view = {
			scores: { [ANA]: 7420, [BETO]: 3300, [CARO]: 3300, [DANI]: 3300 },
			right: { [ANA]: 8, [BETO]: 4, [CARO]: 5, [DANI]: 4 },
		};
		const html = over(view);
		expect(rowsOf(html)).toEqual([
			`1. Ana ${right(8)} ${pts(7420)}`,
			`2. Caro ${right(5)} ${pts(3300)}`,
			`2. ${kit('kit.you', { name: 'Beto' })} ${right(4)} ${pts(3300)}`,
			`2. Dani ${right(4)} ${pts(3300)}`,
		]);
		expect(stepsOf(html)).toEqual([
			`Caro ${pts(3300)} 2`,
			`Ana ${pts(7420)} 1`,
			`Beto ${pts(3300)} 2`,
		]);
	});

	it('says a tie at the top went to more right answers, the winner alone first, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over(tied([BETO], 'right_answers'), texts);
			expect(headlineOf(html), language).toBe(texts('over.wonOne', { names: 'Beto' }));
			expect(detailOf(html), language).toBe(texts('over.tiebreak'));
			expect(rowsOf(html).slice(0, 2), language).toEqual([
				`1. ${kit('kit.you', { name: 'Beto' })} ${texts('over.right', { right: 9, total: 10 })} ${texts('points', { count: 7420 })}`,
				`2. Ana ${texts('over.right', { right: 8, total: 10 })} ${texts('points', { count: 7420 })}`,
			]);
		}
	});

	it('says a tie at the top is a shared victory, naming everyone who won, in each language', () => {
		const shared = tied([ANA, BETO], 'shared', { [ANA]: 8, [BETO]: 8 });
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over(shared, texts);
			const names = language === 'en' ? 'Ana and Beto' : 'Ana y Beto';
			expect(headlineOf(html), language).toBe(texts('over.wonMany', { names }));
			expect(detailOf(html), language).toBe(texts('over.shared'));
			expect(
				rowsOf(html)
					.slice(0, 2)
					.map((row) => row.slice(0, 3)),
				language,
			).toEqual(['1. ', '1. ']);
		}
		expect(headlineOf(over(shared, LANGUAGES.es))).toBe('¡Ganaron Ana y Beto!');
	});

	it('says a game ended for too few players, without a number or tiebreak, over the podium of whoever scored', () => {
		const view = {
			...tied([BETO], 'right_answers'),
			scores: { [ANA]: 7420, [BETO]: 7420, [CARO]: 0, [DANI]: 0 },
			endReason: 'not_enough_players',
			result: null,
		};
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over(view, texts);
			expect(headlineOf(html), language).toBe(kit('kit.notEnough'));
			expect(detailOf(html), language).toBeUndefined();
			const p = texts('points', { count: 7420 });
			expect(stepsOf(html), language).toEqual([`Ana ${p} 2`, `Beto ${p} 1`]);
		}
	});

	it('names a winner who left as one who left', () => {
		const html = over({ winners: ['p-gone'] });
		expect(headlineOf(html)).toBe(t('over.wonOne', { names: kit('scoreboard.gone') }));
	});

	it('says nobody won where the server names no one, rather than “ won!”', () => {
		const html = over({ winners: [] });
		expect(headlineOf(html)).toBeUndefined();
		expect(html).not.toContain(t('over.wonOne', { names: '' }));
	});

	it('folds the game’s questions, and has none to fold where none was revealed', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over({}, texts);
			expect(html, language).toMatch(
				new RegExp(
					`<button[^>]*aria-expanded="false"[^>]*>\\s*<span class="title[^"]*">${texts('over.questions')}</span>`,
				),
			);
		}
		expect(over({ history: [] })).not.toContain(t('over.questions'));
	});

	it('says when the room goes back to the lobby, by the phase’s deadline', () => {
		const now = 1_762_520_009_200;
		expect(
			render(Game, {
				props: {
					context: contextOf(snapshotOf('game_over', { deadline: now + 17_000 }), t, { now }),
				},
			}).body,
		).toContain(kit('kit.lobbyIn', { seconds: 17 }));
		expect(draw(snapshotOf('game_over', { deadline: null }))).not.toContain('kit.lobbyIn');
	});

	it('gives the host “Back to the lobby”, and no one else', () => {
		const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		expect(draw(snapshotOf('game_over', { you: ANA }))).toMatch(back);
		expect(draw(snapshotOf('game_over'))).not.toMatch(back);
		expect(draw(snapshotOf('game_over', { you: ANA, live: false }))).toMatch(
			new RegExp(`<button[^>]*disabled[^>]*>\\s*${kit('kit.toLobby')}`),
		);
	});

	it('ranks only those at the table, one who watches too', () => {
		const html = draw(snapshotOf('game_over', { you: ZOE }));
		expect(rowsOf(html).map((row) => row.split(' ')[1])).toEqual(['Ana', 'Beto', 'Caro', 'Dani']);
		// Dani left: the view keeps her points, the ranking leaves her out.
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
