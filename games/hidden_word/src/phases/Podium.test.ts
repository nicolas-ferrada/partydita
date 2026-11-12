// The game's end drawn to HTML, on game-kit's, in English and Spanish: the podium of the best
// three who scored, who won as the server names them, everyone with their place and points, the
// words played, when the room goes back to the lobby, and the host's way back now. Every number on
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
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	WORD,
} from '../fixtures';
import Game from '../Game.svelte';
import { en } from '../texts/en';
import { es } from '../texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Each item of a list, as drawn. */
function itemsOf(html: string, list: string): string[] {
	const found = new RegExp(`<(?:ol|ul) class="${list}[^"]*"[^>]*>([\\s\\S]*?)</(?:ol|ul)>`).exec(
		html,
	)?.[1];
	return [...(found ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => row ?? '');
}

/** Each item of a list, as it reads: what screen readers skip, its tags and the spaces between gone. */
function rowsOf(html: string, list: string): string[] {
	return itemsOf(html, list).map((row) => {
		let said = row;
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

/** A tie at the top: Ana and Beto, as the server names them both. */
const TIED = {
	...VIEWS.game_over,
	scores: { ...VIEWS.game_over.scores, [ANA]: 15 },
	winners: [ANA, BETO],
};

describe('the game’s end', () => {
	it('stands the top three on the podium, in pts, and names who won, in each language', () => {
		const html = draw(snapshotOf('game_over'));
		expect(stepsOf(html)).toEqual([
			`Ana ${t('points', { count: 12 })} 2`,
			`Beto ${t('points', { count: 15 })} 1`,
			`Caro ${t('points', { count: 6 })} 3`,
		]);
		expect(html).toContain(t('over.wins', { names: 'Beto' }));
		expect(draw(snapshotOf('game_over'), LANGUAGES.es)).toContain(
			LANGUAGES.es('over.wins', { names: 'Beto' }),
		);
	});

	it('ranks everyone with their place and points', () => {
		expect(rowsOf(draw(snapshotOf('game_over')), 'rows')).toEqual([
			`1. ${kit('kit.you', { name: 'Beto' })} ${t('points', { count: 15 })}`,
			`2. Ana ${t('points', { count: 12 })}`,
			`3. Caro ${t('points', { count: 6 })}`,
			`4. Dani ${t('points', { count: 4 })}`,
		]);
	});

	it('marks one who’s away by their faint face alone in the ranking, never in words, and not on the podium, as the production client', () => {
		const seats = SEATS.map((seat) => (seat.id === CARO ? { ...seat, away: true } : seat));
		const html = draw(snapshotOf('game_over', { seats }));
		expect(stepsOf(html)).toEqual([
			`Ana ${t('points', { count: 12 })} 2`,
			`Beto ${t('points', { count: 15 })} 1`,
			`Caro ${t('points', { count: 6 })} 3`,
		]);
		expect(itemsOf(html, 'rows').map((row) => /class="face away[\s"]/.test(row))).toEqual([
			false,
			false,
			true,
			false,
		]);
		expect(rowsOf(html, 'rows')[2]).toBe(`3. Caro ${t('points', { count: 6 })}`);
	});

	it('shares the first place in a tie, on the podium too, and names everyone tied', () => {
		const html = draw(snapshotOf('game_over', { view: TIED }));
		expect(stepsOf(html)).toEqual([
			`Beto ${t('points', { count: 15 })} 1`,
			`Ana ${t('points', { count: 15 })} 1`,
			`Caro ${t('points', { count: 6 })} 3`,
		]);
		expect(rowsOf(html, 'rows').slice(0, 3)).toEqual([
			`1. Ana ${t('points', { count: 15 })}`,
			`1. ${kit('kit.you', { name: 'Beto' })} ${t('points', { count: 15 })}`,
			`3. Caro ${t('points', { count: 6 })}`,
		]);
		expect(html).toContain(t('over.win', { names: 'Ana and Beto' }));
		expect(draw(snapshotOf('game_over', { view: TIED }), LANGUAGES.es)).toContain(
			LANGUAGES.es('over.win', { names: 'Ana y Beto' }),
		);
	});

	it('stands no podium where nobody scored, and says so', () => {
		const view = {
			...VIEWS.game_over,
			scores: { [ANA]: 0, [BETO]: 0, [DANI]: 0 },
			winners: [],
		};
		const html = draw(snapshotOf('game_over', { view }));
		expect(html).not.toContain('class="podium');
		expect(html).toContain(t('over.nobody'));
	});

	it('says a game ended for too few players, without a number, over the podium of whoever scored', () => {
		const view = {
			...VIEWS.game_over,
			players: [BETO, CARO],
			scores: { [BETO]: 15, [CARO]: 0 },
			endReason: 'not_enough_players',
			result: null,
		};
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(snapshotOf('game_over', { view }), texts);
			expect(html, language).toContain(kit('kit.notEnough'));
			expect(stepsOf(html), language).toEqual([`Beto ${texts('points', { count: 15 })} 1`]);
			expect(html, language).not.toContain(texts('over.wins', { names: 'Beto' }));
		}
	});

	it('lists the words played, each with who got it, a popped one alone', () => {
		const view = {
			...VIEWS.game_over,
			history: [...VIEWS.game_over.history, { word: 'MOOSE', outcome: 'popped', by: null }],
		};
		const html = draw(snapshotOf('game_over', { view }));
		expect(html).toContain(t('over.words'));
		expect(rowsOf(html, 'words')).toEqual([
			t('over.wordBy', { word: 'GIRAFFE', name: 'Ana' }),
			t('over.wordBy', { word: WORD, name: 'Beto' }),
			'MOOSE',
		]);
	});

	it('lists no words where none was played', () => {
		const view = { ...VIEWS.game_over, history: [] };
		expect(draw(snapshotOf('game_over', { view }))).not.toContain(t('over.words'));
	});

	it('says when the room goes back to the lobby, by the phase’s deadline', () => {
		expect(draw(snapshotOf('game_over', { deadline: 20_000 }))).toContain(
			kit('kit.lobbyIn', { seconds: 20 }),
		);
		expect(draw(snapshotOf('game_over', { deadline: null }))).not.toContain('kit.lobbyIn');
	});

	it('gives the host “Back to the lobby”, and no one else', () => {
		const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		expect(draw(snapshotOf('game_over', { host: BETO }))).toMatch(back);
		expect(draw(snapshotOf('game_over'))).not.toMatch(back);
		expect(draw(snapshotOf('game_over', { host: BETO, live: false }))).toMatch(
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
