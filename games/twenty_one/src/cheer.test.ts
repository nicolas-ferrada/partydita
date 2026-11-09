// What of the player's own hand is cheered as news, as the production client does: a 21 on the
// deal once a hand, only within 3 s of the deal on the server's clock, so never on a screen that
// comes in later; and a 21 a hit made, as it comes.
import { readTwentyOneGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { cheerAfter, heldOf, NATURAL_NEWS_MS, type Cheer, type Held } from './cheer';
import { BETO, OWN, VIEWS, ZOE } from './fixtures';

const DEALT_AT = 50_000;

/** The player's hand `hand` as a snapshot shows it. */
const held = (cards: readonly string[], { hand = 4, hidden = 0 } = {}): Held =>
	({ hand, dealtAt: DEALT_AT, cards, hidden }) as Held;

describe('heldOf', () => {
	const gameOf = (phase: 'play' | 'result' | 'game_over') =>
		readTwentyOneGame({ phase, view: VIEWS[phase] });

	it('holds the player’s hand on screen, their own cards once their view of it comes', () => {
		const at = { hand: 3, dealtAt: VIEWS.play.dealtAt };
		expect(heldOf(gameOf('play'), OWN, BETO)).toEqual({ ...at, cards: OWN.cards, hidden: 0 });
		expect(heldOf(gameOf('play'), null, BETO)).toEqual({ ...at, cards: ['9S'], hidden: 2 });
	});

	it('holds none for one who watches, on the podium, or without a view it can read', () => {
		expect(heldOf(gameOf('play'), null, ZOE)).toBeNull();
		expect(heldOf(gameOf('game_over'), null, BETO)).toBeNull();
		expect(heldOf(null, OWN, BETO)).toBeNull();
	});
});

describe('a 21 on the deal', () => {
	it('is cheered once their own cards show it, within 3 s of the deal on the server’s clock', () => {
		expect(NATURAL_NEWS_MS).toBe(3_000);
		const dealt = held(['9S'], { hidden: 1 });
		for (const now of [DEALT_AT, DEALT_AT + 250, DEALT_AT + NATURAL_NEWS_MS]) {
			expect(cheerAfter(null, dealt, held(['AS', 'KH']), now), String(now)).toEqual({
				hand: 4,
				kind: 'natural',
			});
		}
	});

	it('is cheered on the screen’s first snapshot, where it comes within 3 s of the deal', () => {
		expect(cheerAfter(null, null, held(['10D', 'AC']), DEALT_AT + 1_000)).toEqual({
			hand: 4,
			kind: 'natural',
		});
	});

	it('is never cheered on a screen that comes in later, as a reconnection', () => {
		for (const before of [null, held(['AS', 'KH'])]) {
			expect(cheerAfter(null, before, held(['AS', 'KH']), DEALT_AT + NATURAL_NEWS_MS + 1)).toBe(
				null,
			);
		}
	});

	it('is never cheered without the server’s time', () => {
		expect(cheerAfter(null, null, held(['AS', 'KH']), null)).toBeNull();
	});

	it('is cheered once a hand: the next snapshots keep it as it was', () => {
		const cheer: Cheer = { hand: 4, kind: 'natural' };
		expect(cheerAfter(cheer, held(['AS', 'KH']), held(['AS', 'KH']), DEALT_AT + 500)).toBe(cheer);
		expect(cheerAfter(cheer, held(['AS', 'KH']), null, DEALT_AT + 500)).toBe(cheer);
	});

	it('is the next hand’s own, where it’s dealt one too', () => {
		const cheer: Cheer = { hand: 3, kind: 'natural' };
		expect(
			cheerAfter(cheer, held(['AS', 'KH'], { hand: 3 }), held(['QS', 'AD']), DEALT_AT),
		).toEqual({ hand: 4, kind: 'natural' });
	});

	it('isn’t cheered while their cards still show face down', () => {
		expect(cheerAfter(null, null, held(['AS'], { hidden: 1 }), DEALT_AT)).toBeNull();
	});
});

describe('a 21 by a hit', () => {
	it('is cheered as the card that makes it comes', () => {
		expect(
			cheerAfter(null, held(['7S', '7H']), held(['7S', '7H', '7D']), DEALT_AT + 9_000),
		).toEqual({ hand: 4, kind: 'twentyOne' });
		expect(
			cheerAfter(null, held(['AS', '5H']), held(['AS', '5H', '5D']), DEALT_AT + 9_000),
		).toEqual({ hand: 4, kind: 'twentyOne' });
	});

	it('isn’t cheered on the screen’s first snapshot, nor as their own view of the deal comes', () => {
		expect(cheerAfter(null, null, held(['7S', '7H', '7D']), DEALT_AT)).toBeNull();
		const dealt = held(['7S'], { hidden: 2 });
		expect(cheerAfter(null, dealt, held(['7S', '7H', '7D']), DEALT_AT)).toBeNull();
	});

	it('isn’t cheered for a card that doesn’t make 21, or for another hand’s', () => {
		expect(cheerAfter(null, held(['7S', '7H']), held(['7S', '7H', '6D']), DEALT_AT)).toBeNull();
		expect(cheerAfter(null, held(['7S', '7H']), held(['7S', '7H', '9D']), DEALT_AT)).toBeNull();
		const before = held(['7S', '7H'], { hand: 3 });
		expect(cheerAfter(null, before, held(['7S', '7H', '7D']), DEALT_AT)).toBeNull();
	});
});
