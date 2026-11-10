// The game's end drawn to HTML, as the production client's, in English and Spanish: the podium or a
// trophy, who won as the server names them, that nobody scored or that too few were left, everyone
// with their place and points, when the room goes back to the lobby, and the host's way back now.
// Every number on it is the view's.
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
	NOW,
	PRIVATE,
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

/** Each row of a list, as it reads: what screen readers skip, its tags and the spaces between gone. */
function rowsOf(html: string, list: string): string[] {
	const found = new RegExp(`<ol class="${list}[^"]*"[^>]*>([\\s\\S]*?)</ol>`).exec(html)?.[1];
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

/** Beto's screen on the game's end, with `view`. */
const at = (
	view: object = VIEWS.game_over,
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot => snapshotOf('game_over', { view, own: PRIVATE.over(2), ...extra });

/** A tie at the top: Beto and Caro, as the server names them both. */
const TIED = {
	...VIEWS.game_over,
	scores: { ...VIEWS.game_over.scores, [CARO]: 12 },
	winners: [BETO, CARO],
};

/** The headline, as it reads. */
const headlineOf = (html: string): string | undefined =>
	/<p class="headline[^"]*" role="status">([^<]*)<\/p>/.exec(html)?.[1];

describe('the game’s end', () => {
	it('stands the top three on the podium, in pts, and names who won, in each language', () => {
		const html = draw(at());
		expect(stepsOf(html)).toEqual([
			`Caro ${t('points', { count: 11 })} 2`,
			`Beto ${t('points', { count: 12 })} 1`,
			`Ana ${t('points', { count: 9 })} 3`,
		]);
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(headlineOf(draw(at(), texts)), language).toBe(texts('over.wins', { names: 'Beto' }));
		}
	});

	it('ranks everyone with their place and points, as the view counts them', () => {
		expect(rowsOf(draw(at()), 'rows')).toEqual([
			`1. ${kit('kit.you', { name: 'Beto' })} ${t('points', { count: 12 })}`,
			`2. Caro ${t('points', { count: 11 })}`,
			`3. Ana ${t('points', { count: 9 })}`,
			`4. Dani ${t('points', { count: 3 })}`,
		]);
		const view = { ...VIEWS.game_over, scores: { [ANA]: 21, [BETO]: 4, [CARO]: 7, [DANI]: 30 } };
		expect(rowsOf(draw(at({ ...view, winners: [DANI] })), 'rows')).toEqual([
			`1. Dani ${t('points', { count: 30 })}`,
			`2. Ana ${t('points', { count: 21 })}`,
			`3. Caro ${t('points', { count: 7 })}`,
			`4. ${kit('kit.you', { name: 'Beto' })} ${t('points', { count: 4 })}`,
		]);
	});

	it('shares the first place in a tie, on the podium too, and names everyone tied', () => {
		const html = draw(at(TIED));
		expect(stepsOf(html)).toEqual([
			`Caro ${t('points', { count: 12 })} 1`,
			`Beto ${t('points', { count: 12 })} 1`,
			`Ana ${t('points', { count: 9 })} 3`,
		]);
		expect(rowsOf(html, 'rows').slice(0, 2)).toEqual([
			`1. ${kit('kit.you', { name: 'Beto' })} ${t('points', { count: 12 })}`,
			`1. Caro ${t('points', { count: 12 })}`,
		]);
		expect(headlineOf(html)).toBe(t('over.win', { names: 'Beto and Caro' }));
		expect(headlineOf(draw(at(TIED), LANGUAGES.es))).toBe(
			LANGUAGES.es('over.win', { names: 'Beto y Caro' }),
		);
	});

	it('stands a trophy alone where nobody scored, and says so, in each language', () => {
		const view = {
			...VIEWS.game_over,
			scores: { [ANA]: 0, [BETO]: 0, [CARO]: 0, [DANI]: 0 },
			winners: [],
		};
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(at(view), texts);
			expect(html, language).not.toContain('class="podium');
			expect(html, language).toContain('class="trophy');
			expect(headlineOf(html), language).toBe(texts('over.nobody'));
		}
	});

	it('says a game ended for too few players in game-kit’s words, with no number, and stands no podium', () => {
		for (const winners of [[], [BETO]]) {
			const view = { ...VIEWS.game_over, endReason: 'not_enough_players', winners };
			for (const [language, texts] of Object.entries(LANGUAGES)) {
				const html = draw(at(view), texts);
				expect(headlineOf(html), language).toBe(kit('kit.notEnough'));
				expect(html, language).not.toContain('class="podium');
				expect(rowsOf(html, 'rows'), language).toHaveLength(4);
			}
		}
	});

	it('stands no podium for one alone', () => {
		const view = { ...VIEWS.game_over, players: [BETO], scores: { [BETO]: 5 } };
		const html = draw(at(view));
		expect(html).not.toContain('class="podium');
		expect(headlineOf(html)).toBe(t('over.wins', { names: 'Beto' }));
	});

	it('names a winner who left as such', () => {
		const view = { ...VIEWS.game_over, winners: ['p-gone'] };
		expect(headlineOf(draw(at(view)))).toBe(t('over.wins', { names: kit('scoreboard.gone') }));
	});

	it('says when the room goes back to the lobby, by the phase’s deadline', () => {
		expect(draw(at(VIEWS.game_over, { deadline: NOW + 20_000 }))).toContain(
			kit('kit.lobbyIn', { seconds: 20 }),
		);
		expect(draw(at(VIEWS.game_over, { deadline: null }))).not.toContain('kit.lobbyIn');
	});

	it('gives the host “Back to the lobby”, and no one else', () => {
		const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		expect(draw(at(VIEWS.game_over, { host: BETO }))).toMatch(back);
		expect(draw(at())).not.toMatch(back);
		expect(draw(at(VIEWS.game_over, { host: BETO, live: false }))).toMatch(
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
