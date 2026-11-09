// The player's own hand as their screen shows it, as the production client does: their cards only
// from their own view of the hand on screen, and until it comes, the table's first card and backs;
// done as their view or the table says; its state; and one press, one hit or stand, for the hand
// on screen, none while one is on its way.
import { readTwentyOneGame, type TwentyOneGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { BETO, CARO, OWN, VIEWS, ZOE } from './fixtures';
import { decisionOf, mineOf, openOf, stateOf } from './mine';

type Hand = Exclude<TwentyOneGame, { phase: 'game_over' }>;

function gameOf(phase: 'play' | 'result', view: unknown = VIEWS[phase]): Hand {
	const game = readTwentyOneGame({ phase, view });
	if (game === null || game.phase === 'game_over') throw new Error(phase);
	return game;
}

const played = gameOf('play');

describe('mineOf', () => {
	it('draws the player’s cards from their own view of the hand on screen', () => {
		expect(mineOf(played, OWN, BETO)).toEqual({ cards: OWN.cards, hidden: 0, done: false });
	});

	it('draws the table’s first card and backs until their view comes', () => {
		expect(mineOf(played, null, BETO)).toEqual({ cards: ['9S'], hidden: 2, done: false });
	});

	it('is done as their own view says, a 21 or a bust the table doesn’t show', () => {
		const own = { hand: 3, cards: ['9S', '7D', '8H'], done: true } as const;
		expect(mineOf(played, own, BETO)?.done).toBe(true);
	});

	it('is done as the table says, a stand their view may not', () => {
		const view = {
			...VIEWS.play,
			hands: { ...VIEWS.play.hands, [BETO]: { cards: ['9S'], hidden: 2, done: true } },
		};
		expect(mineOf(gameOf('play', view), OWN, BETO)?.done).toBe(true);
		expect(mineOf(gameOf('play', view), null, BETO)?.done).toBe(true);
	});

	it('is none for one who wasn’t dealt in', () => {
		expect(mineOf(played, null, ZOE)).toBeNull();
	});

	it('draws every card once the hand settled, done, never from a view of the player’s own', () => {
		const stale = { hand: 3, cards: ['9S', '7D'], done: false } as const;
		expect(mineOf(gameOf('result'), stale, BETO)).toEqual({
			cards: VIEWS.result.hands[BETO].cards,
			hidden: 0,
			done: true,
		});
	});
});

describe('openOf', () => {
	it('is open while the hand is played and isn’t done', () => {
		expect(openOf(played, mineOf(played, OWN, BETO))).toBe(true);
		expect(openOf(played, mineOf(played, null, BETO))).toBe(true);
	});

	it('is closed once done, for one who watches, and once the hand settled', () => {
		expect(openOf(played, { cards: ['AS', 'KH'], hidden: 0, done: true })).toBe(false);
		expect(openOf(played, null)).toBe(false);
		const result = gameOf('result');
		expect(openOf(result, mineOf(result, null, BETO))).toBe(false);
	});
});

describe('stateOf', () => {
	const hand = (cards: readonly string[], done = false, hidden = 0) =>
		({ cards, hidden, done }) as Parameters<typeof stateOf>[0];

	it('says a hand still open is thinking, and one done by choice stood', () => {
		expect(stateOf(hand(['9S', '7D']), true)).toBe('thinking');
		expect(stateOf(hand(['9S', '7D'], true), true)).toBe('stood');
	});

	it('says a 21 on the deal, a 21 by a hit, and a hand over 21', () => {
		expect(stateOf(hand(['AS', 'KH'], true), true)).toBe('natural');
		expect(stateOf(hand(['10D', 'AC'], true), true)).toBe('natural');
		expect(stateOf(hand(['7S', '7H', '7D'], true), true)).toBe('twentyOne');
		expect(stateOf(hand(['9S', '7D', '8H'], true), true)).toBe('bust');
	});

	it('says only thinking or stood of a hand with cards face down, whatever its first card', () => {
		expect(stateOf(hand(['AH'], false, 1), true)).toBe('thinking');
		expect(stateOf(hand(['AH'], true, 1), true)).toBe('stood');
		expect(stateOf(hand(['KD'], false, 3), true)).toBe('thinking');
	});

	it('says every hand stood once it isn’t played anymore', () => {
		expect(stateOf(hand(['9S', '7D']), false)).toBe('stood');
		expect(stateOf(hand(['AH'], false, 1), false)).toBe('stood');
	});

	it('reads everyone else’s hand in play as thinking or stood, never more', () => {
		for (const id of Object.keys(VIEWS.play.hands)) {
			const state = stateOf(played.view.hands[id] as Parameters<typeof stateOf>[0], true);
			expect(['thinking', 'stood'], id).toContain(state);
		}
		expect(stateOf(played.view.hands[CARO] as Parameters<typeof stateOf>[0], true)).toBe('stood');
	});
});

describe('decisionOf', () => {
	it('hits or stands on the hand on screen', () => {
		expect(decisionOf(played.view, 'hit', { open: true, deciding: false })).toMatchObject({
			type: 'game.hit',
			payload: { hand: 3 },
		});
		expect(decisionOf(played.view, 'stand', { open: true, deciding: false })).toMatchObject({
			type: 'game.stand',
			payload: { hand: 3 },
		});
	});

	it('sends nothing while one is on its way, nor once the hand is closed', () => {
		for (const decision of ['hit', 'stand'] as const) {
			expect(decisionOf(played.view, decision, { open: true, deciding: true })).toBeNull();
			expect(decisionOf(played.view, decision, { open: false, deciding: false })).toBeNull();
		}
	});
});
