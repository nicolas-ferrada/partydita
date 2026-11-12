// The game's end drawn to HTML, on game-kit's, in English and Spanish: the podium of the best three
// who scored, who won as the server names them, everyone with their place and points, the dilemmas
// played, folded, when the room goes back to the lobby, and the host's way back now. Every number on
// it is the view's.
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
} from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Each row of the ranking, as it reads: what screen readers skip, its tags and the spaces gone. */
function rowsOf(html: string): string[] {
	const found = /<ol class="rows[^"]*"[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1];
	return [...(found ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => {
		let said = row ?? '';
		// Innermost first, until none is left, as an avatar holds its own hidden initial.
		for (let before = ''; before !== said;) {
			before = said;
			said = said.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '');
		}
		return said
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();
	});
}

/** The podium's steps as they read, second, first and third: name, points and place. */
const stepsOf = (html: string): string[] =>
	[...html.matchAll(/<div class="stand[^"]*">([\s\S]*?)<\/span>\s*<\/div>/g)].map(([, step]) =>
		(step ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim(),
	);

/** The game's end, with its view changed by `change`. */
const over = (change: object, options: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf('game_over', { ...options, view: { ...VIEWS.game_over, ...change } });

const points = (count: number): string => t('points', { count });

describe('the game’s end', () => {
	it('stands the top three on the podium, in pts, and names who won, in each language', () => {
		const html = draw(snapshotOf('game_over'));
		expect(stepsOf(html)).toEqual([
			`Beto ${points(9)} 2`,
			`Ana ${points(12)} 1`,
			`Caro ${points(7)} 3`,
		]);
		expect(html).toContain(t('over.wins', { names: 'Ana' }));
		expect(draw(snapshotOf('game_over'), LANGUAGES.es)).toContain('¡Ganó Ana!');
	});

	it('ranks everyone with their place and points, every number the view’s', () => {
		const html = draw(
			over({ scores: { [ANA]: 31, [BETO]: 17, [CARO]: 17, [DANI]: 0 }, winners: [ANA] }),
		);
		expect(stepsOf(html)).toEqual([
			`Beto ${points(17)} 2`,
			`Ana ${points(31)} 1`,
			`Caro ${points(17)} 2`,
		]);
		expect(rowsOf(html)).toEqual([
			`1. Ana ${points(31)}`,
			`2. ${kit('kit.you', { name: 'Beto' })} ${points(17)}`,
			`2. Caro ${points(17)}`,
			`4. Dani ${points(0)}`,
		]);
	});

	it('shares the first place in a tie, on the podium too, and names everyone tied', () => {
		const tied = over({ scores: { ...VIEWS.game_over.scores, [BETO]: 12 }, winners: [ANA, BETO] });
		const html = draw(tied);
		expect(stepsOf(html)).toEqual([
			`Beto ${points(12)} 1`,
			`Ana ${points(12)} 1`,
			`Caro ${points(7)} 3`,
		]);
		expect(rowsOf(html).slice(0, 3)).toEqual([
			`1. Ana ${points(12)}`,
			`1. ${kit('kit.you', { name: 'Beto' })} ${points(12)}`,
			`3. Caro ${points(7)}`,
		]);
		expect(html).toContain(t('over.win', { names: 'Ana and Beto' }));
		expect(draw(tied, LANGUAGES.es)).toContain('¡Ganaron Ana y Beto!');
	});

	it('stands no podium where nobody scored, and says so, in each language', () => {
		const nobody = over({ scores: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 }, winners: [] });
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(nobody, texts);
			expect(html, language).not.toContain('class="podium');
			expect(html, language).toContain(texts('over.nobody'));
		}
		expect(rowsOf(draw(nobody))).toHaveLength(4);
	});

	it('says a game ended for too few players, without a number, over the podium of whoever scored', () => {
		const early = over({
			players: [ANA, BETO],
			scores: { [ANA]: 12, [BETO]: 0 },
			endReason: 'not_enough_players',
			result: null,
		});
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(early, texts);
			expect(html, language).toContain(kit('kit.notEnough'));
			expect(stepsOf(html), language).toEqual([`Ana ${texts('points', { count: 12 })} 1`]);
			expect(html, language).not.toContain(texts('over.wins', { names: 'Ana' }));
		}
	});

	it('names a winner who left as one who left, and ranks only those at the table', () => {
		const gone = 'p-gone';
		const html = draw(over({ scores: { ...VIEWS.game_over.scores, [gone]: 15 }, winners: [gone] }));
		expect(html).toContain(t('over.wins', { names: kit('scoreboard.gone') }));
		expect(rowsOf(html)).toEqual([
			`1. Ana ${points(12)}`,
			`2. ${kit('kit.you', { name: 'Beto' })} ${points(9)}`,
			`3. Caro ${points(7)}`,
			`4. Dani ${points(4)}`,
		]);
	});

	it('folds the dilemmas played, closed, and has no fold where none was revealed', () => {
		const html = draw(snapshotOf('game_over'));
		expect(html).toMatch(
			new RegExp(
				`<button[^>]*aria-expanded="false"[^>]*>\\s*<span class="title[^"]*">${t('over.dilemmas')}<`,
			),
		);
		expect(html).not.toContain('Pizza forever');
		expect(draw(snapshotOf('game_over'), LANGUAGES.es)).toContain(es['over.dilemmas']);
		expect(draw(over({ history: [], result: null }))).not.toContain(t('over.dilemmas'));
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
		expect(draw(snapshotOf('game_over', { you: ANA, live: false }))).toMatch(
			new RegExp(`<button[^>]*disabled[^>]*>\\s*${kit('kit.toLobby')}`),
		);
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
