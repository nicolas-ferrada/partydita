// A word's result drawn to HTML, as the production client's, in English and Spanish: how the word
// ended, its category, everyone ranked from where they stood before it with what it gave each, held
// back while the word's moment plays, and "Ready" with how many of those here are. Every number on
// it is the view's.
import type { GameSeat, GameSnapshot, GameTranslate } from '@partydita/game-kit';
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
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	WORD,
	ZOE,
} from '../fixtures';
import Game from '../Game.svelte';
import type { Play } from '../play';
import { screenOf } from '../screen';
import { en } from '../texts/en';
import { es } from '../texts/es';
import WordResult from './WordResult.svelte';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Each row of a list, as drawn. */
function itemsOf(html: string, list: string): string[] {
	const found = new RegExp(`<ol class="${list}[^"]*"[^>]*>([\\s\\S]*?)</ol>`).exec(html)?.[1];
	return [...(found ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => row ?? '');
}

/** Each row of a list, as it reads: what screen readers skip, its tags and the spaces between gone. */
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

/** The result's view, ended as `outcome` by `by`. */
const ended = (outcome: string, by: string | null): object => ({
	...VIEWS.word_result,
	result: { ...VIEWS.word_result.result, outcome, by },
});

/** The "Ready" button's HTML, or undefined where there's none. */
const readyButton = (html: string, texts: GameTranslate<typeof en> = t): string | undefined =>
	new RegExp(`<button[^>]*>\\s*${texts('result.ready', { ready: '\\d+', total: '\\d+' })}`).exec(
		html,
	)?.[0];

describe('a word’s result', () => {
	it('says how the word ended, who got it as the view says, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const say = (view: object): string => draw(snapshotOf('word_result', { view }), texts);
			expect(say(ended('guessed', BETO)), language).toContain(
				texts('result.guessed', { name: 'Beto' }),
			);
			expect(say(ended('completed', CARO)), language).toContain(
				texts('result.completed', { name: 'Caro' }),
			);
			expect(say(ended('popped', null)), language).toContain(texts('result.popped'));
		}
	});

	it('shows the word’s category', () => {
		expect(draw(snapshotOf('word_result'))).toContain(`>${VIEWS.word_result.category.name}</span>`);
	});

	it('shows the whole word on its board, every letter as the view shows it, beating', () => {
		const html = draw(snapshotOf('word_result'));
		const tiles = [
			...html.matchAll(/<span class="cell tile (hidden|shown|typed)[^"]*">([\s\S]*?)<\/span>/g),
		];
		expect(tiles.map(([, kind]) => kind)).toEqual(Array(9).fill('shown'));
		expect(
			tiles.map(([, , inside]) => (inside ?? '').replace(/<[^>]+>/g, '').trim()).join(''),
		).toBe(WORD.replace(' ', ''));
		expect(tiles.every(([, , inside]) => (inside ?? '').includes('class="pop'))).toBe(true);
	});

	it('draws the balloon’s burst where it popped, and no balloon otherwise', () => {
		const popped = draw(snapshotOf('word_result', { view: ended('popped', null) }));
		expect(popped.match(/<line class="ray/g)?.length).toBe(10);
		for (const outcome of ['guessed', 'completed'] as const) {
			const html = draw(snapshotOf('word_result', { view: ended(outcome, BETO) }));
			expect(html, outcome).not.toContain('<svg class="balloon');
		}
	});

	it('ranks everyone from where they stood before the word, with what it gave each, in pts', () => {
		const html = draw(snapshotOf('word_result'));
		// Drawn as they stood before the word, in the room's order, each moved to its place, from
		// which the ranking slides as it shows.
		expect(rowsOf(html, 'ranked')).toEqual([
			`Ana ${kit('kit.gained', { points: 3 })} ${t('points', { count: 1 })}`,
			`${kit('kit.you', { name: 'Beto' })} ${kit('kit.gained', { points: 6 })} ${t('points', { count: 3 })}`,
			`Caro ${kit('kit.gained', { points: 2 })} ${t('points', { count: 0 })}`,
			`Dani ${kit('kit.gained', { points: 1 })} ${t('points', { count: 0 })}`,
		]);
		expect(html).toContain('--ranked-row: 40px;');
		expect(html).toContain('style="--ranked-one: 1;');
		expect(html).toContain('style="--ranked-one: 0;');
	});

	it('marks one who’s away by their faint face alone, never in words, as the production client', () => {
		const seats = SEATS.map((seat) => (seat.id === DANI ? { ...seat, away: true } : seat));
		const html = draw(snapshotOf('word_result', { seats }));
		expect(itemsOf(html, 'ranked').map((row) => /class="face away[\s"]/.test(row))).toEqual([
			false,
			false,
			false,
			true,
		]);
		expect(rowsOf(html, 'ranked')[3]).toBe(
			`Dani ${kit('kit.gained', { points: 1 })} ${t('points', { count: 0 })}`,
		);
	});

	it('shows no gain for one the word gave nothing', () => {
		const view = {
			...VIEWS.word_result,
			result: { ...VIEWS.word_result.result, points: { [BETO]: 6 } },
		};
		expect(rowsOf(draw(snapshotOf('word_result', { view })), 'ranked')[0]).toBe(
			`Ana ${t('points', { count: 4 })}`,
		);
	});

	it('says how many of those here are ready, the bots counted, the away only where they said it first, the audience not', () => {
		const seats: readonly GameSeat[] = SEATS.map((seat) =>
			seat.id === CARO ? { ...seat, bot: true } : seat.id === DANI ? { ...seat, away: true } : seat,
		);
		const view = {
			...VIEWS.word_result,
			players: [...VIEWS.word_result.players, AUDIENCE_SEAT],
			scores: { ...VIEWS.word_result.scores, [AUDIENCE_SEAT]: 0 },
			ready: [ANA],
		};
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(draw(snapshotOf('word_result', { view, seats }), texts), language).toContain(
				texts('result.ready', { ready: 1, total: 3 }),
			);
		}
		// One who said it before stepping away still counts, so that the count never drops as they go.
		expect(
			draw(snapshotOf('word_result', { view: { ...view, ready: [ANA, DANI] }, seats })),
		).toContain(t('result.ready', { ready: 2, total: 4 }));
		expect(draw(snapshotOf('word_result'))).toContain(t('result.ready', { ready: 1, total: 4 }));
	});

	it('turns “Ready” off once the player said it, and while the room opens again', () => {
		expect(readyButton(draw(snapshotOf('word_result')))).not.toContain('disabled');
		const said = { ...VIEWS.word_result, ready: [ANA, BETO] };
		expect(readyButton(draw(snapshotOf('word_result', { view: said })))).toContain('disabled');
		expect(readyButton(draw(snapshotOf('word_result', { live: false })))).toContain('disabled');
	});

	it('keeps “Ready” in the foot, in sight under what scrolls', () => {
		const html = draw(snapshotOf('word_result'));
		expect(readyButton(html.slice(html.indexOf('class="foot')))).toBeDefined();
		expect(readyButton(html.slice(0, html.indexOf('class="foot')))).toBeUndefined();
	});

	it('gives no “Ready” to one who watches', () => {
		expect(readyButton(draw(snapshotOf('word_result', { you: ZOE })))).toBeUndefined();
		expect(
			readyButton(draw(snapshotOf('word_result', { watching: true }), LANGUAGES.es), LANGUAGES.es),
		).toBeUndefined();
	});

	it('holds the ranking back while the word’s moment plays, and nothing else', () => {
		const screen = screenOf(snapshotOf('word_result'));
		const game = screen.game;
		if (game?.phase !== 'word_result') throw new Error('the result doesn’t read');
		const play: Play = {
			t,
			kit,
			clock: { now: () => 0 },
			you: BETO,
			seatOf: (id) => screen.seats.get(id),
			nameOf: (id) => screen.seats.get(id)?.name ?? id,
			labelOf: (id) => id,
			send() {},
			claimBack: () => () => {},
			sound: { play() {} },
		};
		const result = (ranking: boolean): string =>
			render(WordResult, {
				props: { view: game.view, play, short: false, ranking },
			}).body.replace(/<!--.*?-->/g, '');
		const held = result(false);
		expect(rowsOf(held, 'ranked')).toEqual([]);
		expect(held).toContain(t('result.guessed', { name: 'Beto' }));
		expect(rowsOf(result(true), 'ranked')).toHaveLength(4);
	});
});
