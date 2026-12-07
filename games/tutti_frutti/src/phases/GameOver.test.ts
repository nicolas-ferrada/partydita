// The game's end drawn to HTML, in English and Spanish, on game-kit's: the podium of the best three
// who scored, who won as the server names them and how a tie broke, everyone with their
// place and points, who wrote each player's category, when the room goes back to the lobby, and the
// host's way back now. Every number on it is the view's.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	INPUT_OPENS_AT,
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

/** The server's time on the fixtures' clock. */
const NOW = INPUT_OPENS_AT + 20_000;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Beto's screen on the podium, its view changed by `extra`, 17 s before the lobby. */
const at = (extra: object = {}, room: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf('game_over', {
		view: { ...VIEWS.game_over, ...extra },
		deadline: NOW + 17_000,
		...room,
	});

/** Each item of a list, as it reads: what screen readers skip, its tags and the spaces between gone. */
function rowsOf(html: string, list: string): string[] {
	const found = new RegExp(`<(?:ol|ul) class="${list}[^"]*"[^>]*>([\\s\\S]*?)</(?:ol|ul)>`).exec(
		html,
	)?.[1];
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

/** Ana and Beto tied at the top, as the server settles it. */
const tied = (tiebreak: string, winners: readonly string[]): object => ({
	scores: { [ANA]: 47, [BETO]: 47, [CARO]: 33, [DANI]: 12, [AUDIENCE_SEAT]: 21 },
	winners,
	tiebreak,
});

describe('the game’s end', () => {
	it('stands the top three on the podium, in pts, and names who won, in each language', () => {
		for (const texts of Object.values(LANGUAGES)) {
			const html = draw(at(), texts);
			expect(stepsOf(html)).toEqual([
				`Ana ${texts('points', { count: 40 })} 2`,
				`Beto ${texts('points', { count: 70 })} 1`,
				`Caro ${texts('points', { count: 35 })} 3`,
			]);
			expect(html).toContain(texts('over.wins', { names: 'Beto' }));
			expect(html).not.toContain(texts('over.tiebreakUnique'));
			expect(html).not.toContain(texts('over.tiebreakShared'));
		}
	});

	it('puts a tie’s winner alone first where more unique answers broke it, and says so', () => {
		for (const texts of Object.values(LANGUAGES)) {
			const html = draw(at(tied('unique_answers', [BETO])), texts);
			expect(stepsOf(html)).toEqual([
				`Ana ${texts('points', { count: 47 })} 2`,
				`Beto ${texts('points', { count: 47 })} 1`,
				`Caro ${texts('points', { count: 33 })} 3`,
			]);
			expect(html).toContain(texts('over.wins', { names: 'Beto' }));
			expect(html).toContain(texts('over.tiebreakUnique'));
		}
	});

	it('shares the first place in a shared victory, naming every winner, and says so', () => {
		for (const texts of Object.values(LANGUAGES)) {
			const html = draw(at(tied('shared', [ANA, BETO])), texts);
			expect(stepsOf(html)).toEqual([
				`Beto ${texts('points', { count: 47 })} 1`,
				`Ana ${texts('points', { count: 47 })} 1`,
				`Caro ${texts('points', { count: 33 })} 3`,
			]);
			expect(html).toContain(texts('over.win', { names: `Ana ${texts('and')} Beto` }));
			expect(html).toContain(texts('over.tiebreakShared'));
		}
	});

	it('ranks everyone with their place and points, the audience’s seat once it scored', () => {
		const html = draw(at(tied('shared', [ANA, BETO])));
		expect(rowsOf(html, 'rows')).toEqual([
			`1. Ana ${t('points', { count: 47 })}`,
			`1. ${kit('kit.you', { name: 'Beto' })} ${t('points', { count: 47 })}`,
			`3. Caro ${t('points', { count: 33 })}`,
			`4. ${kit('scoreboard.audience')} ${t('points', { count: 21 })}`,
			`5. Dani ${t('points', { count: 12 })}`,
		]);
	});

	it('tells who wrote each player’s category, now that it’s over, in each language', () => {
		for (const texts of Object.values(LANGUAGES)) {
			const html = draw(at(), texts);
			expect(html).toContain(texts('over.categoriesBy'));
			expect(rowsOf(html, 'written')).toEqual([
				texts('over.writtenBy', { category: 'A Simpsons character', name: 'Caro' }),
			]);
		}
		const none = draw(at({ categories: [{ id: 'animal', name: 'Animal' }] }));
		expect(none).not.toContain(t('over.categoriesBy'));
	});

	it('tells who wrote every player’s category the game played, one a round, in the order played', () => {
		const html = draw(
			at({
				categories: [
					{ id: 'animal', name: 'Animal' },
					{ id: 'player_3', name: 'Things in a fridge', by: DANI },
					{ id: 'player_1', name: 'A Simpsons character', by: CARO },
					{ id: 'player_2', name: 'Board games', by: ANA },
				],
			}),
		);
		expect(rowsOf(html, 'written')).toEqual([
			t('over.writtenBy', { category: 'Things in a fridge', name: 'Dani' }),
			t('over.writtenBy', { category: 'A Simpsons character', name: 'Caro' }),
			t('over.writtenBy', { category: 'Board games', name: 'Ana' }),
		]);
	});

	it('says when the room goes back to the lobby, and offers the host to go now', () => {
		const html = draw(at());
		expect(html).toContain(kit('kit.lobbyIn', { seconds: 17 }));
		expect(html).not.toContain(kit('kit.toLobby'));
		const host = draw(at({}, { you: ANA }));
		expect(host).toMatch(new RegExp(`<button(?![^>]*disabled)[^>]*>\\s*${kit('kit.toLobby')}`));
		const reconnecting = draw(at({}, { you: ANA, live: false }));
		expect(reconnecting).toMatch(new RegExp(`<button[^>]*disabled[^>]*>\\s*${kit('kit.toLobby')}`));
	});

	it('says a game ended for too few players, with no tiebreak, over the podium of whoever scored', () => {
		const html = draw(at({ ...tied('unique_answers', [BETO]), endReason: 'not_enough_players' }));
		expect(html).toContain(kit('kit.notEnough'));
		expect(html).not.toContain(t('over.wins', { names: 'Beto' }));
		expect(html).not.toContain(t('over.tiebreakUnique'));
		expect(stepsOf(html)).toEqual([
			`Ana ${t('points', { count: 47 })} 2`,
			`Beto ${t('points', { count: 47 })} 1`,
			`Caro ${t('points', { count: 33 })} 3`,
		]);
		expect(rowsOf(html, 'rows')).toHaveLength(5);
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
