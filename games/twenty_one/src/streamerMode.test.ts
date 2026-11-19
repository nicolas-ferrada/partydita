// 21 in streamer mode, drawn to HTML in English and Spanish as it first shows: until every hand
// turned, the player's hand as the table shows anyone's, their first card and backs, with no total,
// and Hit and Stand where they always are, while the table sees it played; the rest of it only in the
// secret card, face down, which holds nothing of it while it's down; the screen the same whatever
// their own view holds, a 21 or a bust included. Once every hand turned, their hand and how it ended,
// as ever. Out of streamer mode, no secret card, and the hand where it always was.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	audienceOf,
	BETO,
	contextOf,
	kit,
	OWN,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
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

/** Beto's screen in `phase`, in streamer mode. */
const streaming = (
	phase: 'play' | 'result' | 'game_over',
	extra: Parameters<typeof snapshotOf>[1] = {},
): GameSnapshot => ({ ...snapshotOf(phase, extra), streamerMode: true });

/** The player's own hand, at the foot of their table's card, up to the other tables, if any. */
const mineOf = (html: string): string => {
	const start = html.indexOf('<div class="mine');
	const end = html.indexOf('<div class="side', start);
	return html.slice(start, end < 0 ? undefined : end);
};

/** What a screen reader hears of the player's cards. */
const cardsOf = (html: string): string | undefined =>
	/role="img" aria-label="([^"]*)"/.exec(mineOf(html))?.[1];

/** The player's own total. */
const totalOf = (html: string): string | undefined =>
	/<p class="total[^"]*">([^<]*)<\/p>/.exec(mineOf(html))?.[1]?.trim();

/** Hit and Stand, wherever they show. */
const ACTIONS = /data-place="(hit|stand)"/;

/** The secret card, face down, as game-kit draws it. */
const FACE_DOWN = /<button type="button" class="face down svelte-[\w-]+" aria-pressed="false">/;

/** Beto's own view of the hand, by what it holds: his three cards, a bust, or a 21 on the deal. */
const OWNS = {
	twenty: OWN,
	bust: { ...OWN, cards: ['9S', '7D', 'KH'], done: true },
	natural: { hand: 3, cards: ['KS', 'AS'], done: true },
} as const;

/** The hand as it's played, with Beto dealt two cards, for a 21 on the deal. */
const DEALT = {
	...VIEWS.play,
	hands: { ...VIEWS.play.hands, [BETO]: { cards: ['KS'], hidden: 1, done: false } },
};

describe('21 in streamer mode', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows the hand being played as the table does, with Hit and Stand, the rest in the secret card', () => {
			for (const own of [null, OWNS.twenty, OWNS.bust]) {
				const html = draw(streaming('play', { own }), t);
				expect(cardsOf(html)).toBe(rowLabel(t, ['9S'], 2));
				expect(totalOf(html)).toBe('');
				expect(html).toMatch(ACTIONS);
				expect(html).toMatch(FACE_DOWN);
				expect(html).toContain(kit('kit.secretDown'));
				expect(html).not.toContain(rowLabel(t, OWNS.twenty.cards));
				expect(html).not.toContain(rowLabel(t, OWNS.bust.cards));
				expect(html).not.toContain(t('state.bust'));
				expect(html).toContain(t('hand.hint'));
			}
		});

		it('draws the same screen whatever the player’s own view of the hand holds, a bust included', () => {
			const table = draw(streaming('play', { own: null }), t);
			expect(draw(streaming('play', { own: OWNS.twenty }), t)).toBe(table);
			expect(draw(streaming('play', { own: OWNS.bust }), t)).toBe(table);
		});

		it('cheers no 21 on the deal, nor shows it, while it’s still news', () => {
			const dealt = draw(streaming('play', { view: DEALT, own: null }), t, 1_000);
			const natural = draw(streaming('play', { view: DEALT, own: OWNS.natural }), t, 1_000);
			expect(natural).toBe(dealt);
			expect(natural).not.toContain(t('state.natural'));
			expect(natural).not.toContain('confetti');
		});

		it('keeps the settled hand face down but its first card until every hand turned', () => {
			const html = draw(streaming('result'), t);
			expect(cardsOf(html)).toBe(rowLabel(t, ['9S'], 2, true));
			expect(totalOf(html)).toBe('');
			expect(html).toMatch(FACE_DOWN);
		});

		it('shows the hand and how it ended once every hand turned, the card still there, face down', () => {
			const html = draw(streaming('result'), t, TURNED);
			expect(cardsOf(html)).toBe(rowLabel(t, ['9S', '7D', '4H'], 0, true));
			expect(totalOf(html)).toBe('20');
			expect(html).toMatch(FACE_DOWN);
		});

		it('keeps the audience’s seat’s hand in the card, for someone in the audience', () => {
			const html = draw({ ...audienceOf('play'), streamerMode: true }, t);
			expect(cardsOf(html)).toBe(rowLabel(t, ['QS'], 2));
			expect(html).toMatch(FACE_DOWN);
		});

		it('draws no secret card for one who watches the hand, nor on the podium', () => {
			expect(draw(streaming('play', { you: ZOE, own: null }), t)).not.toMatch(FACE_DOWN);
			expect(draw(streaming('game_over'), t)).not.toMatch(FACE_DOWN);
		});
	});
});

describe('21 out of streamer mode', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows the player’s own cards, total, Hit and Stand, as before, with no secret card', () => {
			const left = snapshotOf('play', { own: OWN });
			for (const room of [left, { ...left, streamerMode: false }]) {
				const html = draw(room, t);
				expect(cardsOf(html)).toBe(rowLabel(t, OWN.cards));
				expect(totalOf(html)).toBe('20');
				expect(html).toMatch(ACTIONS);
				expect(html).not.toMatch(FACE_DOWN);
			}
		});

		it('shows the player’s settled hand face up before every hand turned, as before', () => {
			const html = draw(snapshotOf('result'), t);
			expect(cardsOf(html)).toBe(rowLabel(t, ['9S', '7D', '4H'], 0, true));
			expect(html).not.toMatch(FACE_DOWN);
		});
	});
});
