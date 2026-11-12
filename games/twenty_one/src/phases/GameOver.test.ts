// The game's end drawn to HTML, on game-kit's, in English and Spanish: the podium of the best three
// who scored, who won and how a tie at the top was settled, everyone with their place, points and hands
// won, equal totals by more hands won, when the room goes back to the lobby, and the host's way back
// now. Every place, point and winner on it is the view's.
import { pointsOf, type GameSnapshot, type GameTranslate } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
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

const pts = (count: number): string => pointsOf(kit, count);

/** "1 hand won", "4 hands won", in the language of `texts`. */
const won = (count: number, texts: GameTranslate<typeof en> = t): string =>
	count === 1 ? texts('over.handsWonOne') : texts('over.handsWon', { count });

const you = (name: string): string => kit('kit.you', { name });

/** A tie at the top between Ana and Beto, settled as `tiebreak` says. */
const tied = (winners: readonly string[], tiebreak: string, wins = { [ANA]: 4, [BETO]: 6 }) => ({
	scores: { ...VIEWS.game_over.scores, [ANA]: 6, [BETO]: 6 },
	wins: { ...VIEWS.game_over.wins, ...wins },
	winners,
	tiebreak,
});

describe('the game’s end', () => {
	it('stands the top three on the podium, in points, and names who won, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over({}, texts);
			expect(stepsOf(html), language).toEqual([
				`Beto ${pts(5)} 2`,
				`Ana ${pts(6)} 1`,
				`Caro ${pts(3)} 3`,
			]);
			expect(headlineOf(html), language).toBe(texts('over.wonOne', { names: 'Ana' }));
			expect(detailOf(html), language).toBeUndefined();
		}
		expect(headlineOf(over({}, LANGUAGES.es))).toBe(es['over.wonOne'].replace('{names}', 'Ana'));
	});

	it('ranks everyone with their place, points and hands won, as the view counts them', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(rowsOf(over({}, texts)), language).toEqual([
				`1. Ana ${won(5, texts)} ${pts(6)}`,
				`2. ${you('Beto')} ${won(4, texts)} ${pts(5)}`,
				`3. Caro ${won(3, texts)} ${pts(3)}`,
				`4. Dani ${won(2, texts)} ${pts(2)}`,
			]);
		}
		expect(rowsOf(over({}, LANGUAGES.es))[0]).toBe(
			`1. Ana ${es['over.handsWon'].replace('{count}', '5')} ${pts(6)}`,
		);
	});

	it('says one hand won and one point in the singular, and none as none', () => {
		const view = {
			scores: { [ANA]: 6, [BETO]: 5, [CARO]: 1, [DANI]: 0 },
			wins: { [ANA]: 5, [BETO]: 4, [CARO]: 1 },
		};
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(rowsOf(over(view, texts)).slice(2), language).toEqual([
				`3. Caro ${texts('over.handsWonOne')} ${kit('kit.point')}`,
				`4. Dani ${texts('over.handsWon', { count: 0 })} ${pts(0)}`,
			]);
		}
	});

	it('orders equal totals by more hands won, sharing their place', () => {
		const view = {
			scores: { [ANA]: 6, [BETO]: 3, [CARO]: 3, [DANI]: 3 },
			wins: { [ANA]: 5, [BETO]: 2, [CARO]: 3, [DANI]: 2 },
		};
		const html = over(view);
		expect(rowsOf(html)).toEqual([
			`1. Ana ${won(5)} ${pts(6)}`,
			`2. Caro ${won(3)} ${pts(3)}`,
			`2. ${you('Beto')} ${won(2)} ${pts(3)}`,
			`2. Dani ${won(2)} ${pts(3)}`,
		]);
		expect(stepsOf(html)).toEqual([`Caro ${pts(3)} 2`, `Ana ${pts(6)} 1`, `Beto ${pts(3)} 2`]);
	});

	it('says a tie at the top went to more hands won, the winner alone first, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over(tied([BETO], 'hands_won'), texts);
			expect(headlineOf(html), language).toBe(texts('over.wonOne', { names: 'Beto' }));
			expect(detailOf(html), language).toBe(texts('over.tiebreak'));
			expect(rowsOf(html).slice(0, 2), language).toEqual([
				`1. ${you('Beto')} ${won(6, texts)} ${pts(6)}`,
				`2. Ana ${won(4, texts)} ${pts(6)}`,
			]);
			expect(stepsOf(html), language).toEqual([
				`Ana ${pts(6)} 2`,
				`Beto ${pts(6)} 1`,
				`Caro ${pts(3)} 3`,
			]);
		}
		expect(detailOf(over(tied([BETO], 'hands_won'), LANGUAGES.es))).toBe(es['over.tiebreak']);
	});

	it('says a tie at the top is a shared victory, naming everyone who won, in each language', () => {
		const shared = tied([ANA, BETO], 'shared', { [ANA]: 5, [BETO]: 5 });
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over(shared, texts);
			const names = `Ana ${texts('and')} Beto`;
			expect(headlineOf(html), language).toBe(texts('over.wonMany', { names }));
			expect(detailOf(html), language).toBe(texts('over.shared'));
			expect(rowsOf(html).slice(0, 3), language).toEqual([
				`1. Ana ${won(5, texts)} ${pts(6)}`,
				`1. ${you('Beto')} ${won(5, texts)} ${pts(6)}`,
				`3. Caro ${won(3, texts)} ${pts(3)}`,
			]);
		}
		expect(headlineOf(over(shared, LANGUAGES.es))).toBe(
			es['over.wonMany'].replace('{names}', `Ana ${es.and} Beto`),
		);
	});

	it('says a game ended for too few players, without a number or tiebreak, over the podium of whoever scored', () => {
		const view = { ...tied([BETO], 'hands_won'), endReason: 'not_enough_players', result: null };
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = over(view, texts);
			expect(headlineOf(html), language).toBe(kit('kit.notEnough'));
			expect(detailOf(html), language).toBeUndefined();
			expect(stepsOf(html), language).toEqual([
				`Ana ${pts(6)} 2`,
				`Beto ${pts(6)} 1`,
				`Caro ${pts(3)} 3`,
			]);
			// Everyone still with their place, points and hands won, as the view counts them.
			expect(rowsOf(html)[0], language).toBe(`1. ${you('Beto')} ${won(6, texts)} ${pts(6)}`);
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

	it('names the audience’s seat where it played, with its points and hands won', () => {
		const view = {
			players: [ANA, BETO, AUDIENCE_SEAT],
			scores: { [ANA]: 6, [BETO]: 5, [AUDIENCE_SEAT]: 7 },
			wins: { [ANA]: 5, [BETO]: 4, [AUDIENCE_SEAT]: 6 },
			winners: [AUDIENCE_SEAT],
		};
		const html = over(view);
		expect(headlineOf(html)).toBe(t('over.wonOne', { names: kit('scoreboard.audience') }));
		expect(rowsOf(html)[0]).toBe(`1. ${kit('scoreboard.audience')} ${won(6)} ${pts(7)}`);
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

	it('ranks only those at the table, as one who watches sees it too', () => {
		const html = draw(snapshotOf('game_over', { you: ZOE }));
		expect(rowsOf(html).map((row) => row.split(' ')[1])).toEqual(['Ana', 'Beto', 'Caro', 'Dani']);
		// Dani left: the view keeps her points and hands won, the ranking leaves her out.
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
