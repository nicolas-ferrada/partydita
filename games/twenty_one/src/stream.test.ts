// 21 on a stream page, drawn to HTML in English and Spanish as the streamer plays it, with no private
// view: until every hand turned, their hand as the table shows anyone's, their first card and backs,
// with no total, no ring, and "Hidden on stream", compact, where Hit and Stand or how their hand
// stands would show, whether it stood, went over or made 21; nothing of their cards even where a
// private view came. Once every hand turned, their hand and how it ended, as on their own screen.
// Off a stream page, each draws as before.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { BETO, contextOf, kit, OWN, snapshotOf, translatorOf, VIEWS, ZOE } from './fixtures';
import Game from './Game.svelte';
import { rowLabel } from './labels';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** When every hand of the fixtures' result has turned, on the server's clock. */
const TURNED = VIEWS.result.revealAt + 5_000;

/** The screen's HTML at `now` on the server's clock, without the markers Svelte leaves. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>, now = 0): string =>
	render(Game, {
		props: { context: contextOf(room, t, () => new Promise(() => {}), now) },
	}).body.replace(/<!--.*?-->/gs, '');

/** Beto's screen in `phase`, on a stream page or off it. */
const roomOf = (
	phase: 'play' | 'result',
	onStream: boolean,
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot => ({ ...snapshotOf(phase, extra), onStream });

/** The player's own hand's panel. */
const mineOf = (html: string): string => {
	const start = html.indexOf('<div class="mine');
	return html.slice(start, html.indexOf('<div class="rows', start));
};

/** Each "Hidden on stream" drawn, by its size. */
const coversIn = (html: string): ('full' | 'compact')[] =>
	[...html.matchAll(/class="hidden( compact)? svelte-[\w-]+"/g)].map(([, compact]) =>
		compact ? 'compact' : 'full',
	);

/** What a screen reader hears of the player's cards. */
const cardsOf = (html: string): string | undefined =>
	/role="img" aria-label="([^"]*)"/.exec(mineOf(html))?.[1];

/** The player's own total. */
const totalOf = (html: string): string | undefined =>
	/<p class="total[^"]*">([^<]*)<\/p>/.exec(mineOf(html))?.[1]?.trim();

/** Hit and Stand, wherever they show. */
const ACTIONS = /data-place="(hit|stand)"/;

/** How the player's hand stands, in `t`'s words, under it. */
const STATE = /<p class="state[^"]*">/;

/** The play phase with Beto's hand done, as a stand is public. */
const stood = {
	...VIEWS.play,
	hands: { ...VIEWS.play.hands, [BETO]: { cards: ['9S'], hidden: 2, done: true } },
};

describe('21 on a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows the hand being played as the table does, and covers the rest of it', () => {
			for (const own of [null, OWN, { ...OWN, cards: ['9S', '7D', '5H'], done: true }]) {
				const html = draw(roomOf('play', true, { own }), t);
				expect(cardsOf(html)).toBe(rowLabel(t, ['9S'], 2));
				expect(totalOf(html)).toBe('');
				expect(coversIn(html)).toEqual(['compact']);
				expect(mineOf(html)).toContain(kit('kit.hiddenOnStream'));
				expect(html).not.toMatch(ACTIONS);
				expect(html).not.toMatch(STATE);
				expect(mineOf(html)).not.toMatch(/class="panel highlight/);
				expect(html).toContain(t('hand.hint'));
			}
		});

		it('covers whether the hand stood too, as how it stands is the player’s', () => {
			const html = draw(roomOf('play', true, { view: stood }), t);
			expect(coversIn(html)).toEqual(['compact']);
			expect(html).not.toMatch(STATE);
			expect(html).not.toContain(t('hand.waiting', { state: t('state.stood') }));
		});

		it('keeps the settled hand face down but its first card until every hand turned', () => {
			const html = draw(roomOf('result', true), t);
			expect(cardsOf(html)).toBe(rowLabel(t, ['9S'], 2, true));
			expect(totalOf(html)).toBe('');
			expect(coversIn(html)).toEqual(['compact']);
			expect(html).not.toMatch(STATE);
			expect(html).not.toContain(t('state.natural'));
		});

		it('shows the hand and how it ended once every hand turned, with nothing covered', () => {
			const html = draw(roomOf('result', true), t, TURNED);
			expect(cardsOf(html)).toBe(rowLabel(t, ['9S', '7D', '4H'], 0, true));
			expect(totalOf(html)).toBe('20');
			expect(coversIn(html)).toEqual([]);
		});

		it('tells a streamer who wasn’t dealt in that they watch, with nothing covered', () => {
			const html = draw(roomOf('play', true, { you: ZOE, own: null }), t);
			expect(html).toContain(t('watching'));
			expect(coversIn(html)).toEqual([]);
		});
	});
});

describe('21 off a stream page', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows the player’s own cards, total, Hit and Stand, as before', () => {
			const left = snapshotOf('play', { own: OWN });
			for (const room of [left, { ...left, onStream: false }]) {
				const html = draw(room, t);
				expect(cardsOf(html)).toBe(rowLabel(t, OWN.cards));
				expect(totalOf(html)).toBe('20');
				expect(html).toMatch(ACTIONS);
				expect(coversIn(html)).toEqual([]);
			}
		});

		it('shows the player’s settled hand face up before every hand turned, as before', () => {
			const html = draw(roomOf('result', false), t);
			expect(cardsOf(html)).toBe(rowLabel(t, ['9S', '7D', '4H'], 0, true));
			expect(html).toMatch(STATE);
			expect(coversIn(html)).toEqual([]);
		});
	});
});
