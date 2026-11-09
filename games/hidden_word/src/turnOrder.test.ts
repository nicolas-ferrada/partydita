import { readHiddenWordGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, VIEWS } from './fixtures';
import { centerOn, seatLayout, turnOrderOf } from './turnOrder';

const game = (phase: string, view: object) => readHiddenWordGame({ phase, view });

describe('the turn order', () => {
	it('shows the word’s order, whose turn it is and who comes next, as the view says', () => {
		expect(turnOrderOf(game('turn', VIEWS.turn))).toEqual({
			seats: [CARO, DANI, ANA, BETO],
			current: DANI,
			next: ANA,
		});
	});

	it('takes who comes next from the view, never from the order', () => {
		// After Dani in the order comes Ana, but the server says Beto plays next, as when Ana is away.
		const skipping = { ...VIEWS.turn, next: BETO };
		expect(turnOrderOf(game('turn', skipping))?.next).toBe(BETO);
		// Back to whoever plays now: the view says none comes next.
		expect(turnOrderOf(game('turn', { ...VIEWS.turn, next: null }))?.next).toBeNull();
		// A server that doesn't say: nobody is marked.
		const unsaid: Record<string, unknown> = { ...VIEWS.turn };
		delete unsaid.next;
		expect(turnOrderOf(game('turn', unsaid))?.next).toBeNull();
	});

	it('leaves out who left the table, who keep their place in the view’s order', () => {
		const left = { ...VIEWS.turn, players: [ANA, BETO, DANI] };
		expect(turnOrderOf(game('turn', left))?.seats).toEqual([DANI, ANA, BETO]);
	});

	it('shows only during turns, and only for a word of more than one player', () => {
		expect(turnOrderOf(game('word_result', VIEWS.word_result))).toBeNull();
		expect(turnOrderOf(game('game_over', VIEWS.game_over))).toBeNull();
		expect(turnOrderOf(null)).toBeNull();
		const alone = { ...VIEWS.turn, order: [DANI], turnOf: DANI, next: null };
		expect(turnOrderOf(game('turn', alone))).toBeNull();
	});
});

describe('the turn order’s seats', () => {
	it('are roomy, with an arrow between each two, where they all fit', () => {
		// Seven fit in the production client's column, 528 px inside its padding.
		const roomy = { narrow: false, seat: 56, small: false, gap: 0, step: 72 };
		expect(seatLayout(7, 528)).toEqual(roomy);
		expect(seatLayout(2, undefined)).toEqual(roomy);
	});

	it('narrow, with no arrows, where they don’t, a gap between each two that the row sets', () => {
		expect(seatLayout(8, 528)).toEqual({ narrow: true, seat: 56, small: false, gap: 4, step: 60 });
	});

	it('narrow down to the seat that still holds the framed avatar on the turn, smaller', () => {
		expect(seatLayout(8, 358)).toMatchObject({ seat: 41.25, small: true, step: 45.25 });
		expect(seatLayout(12, 358)).toMatchObject({ seat: 40, small: true, step: 44 });
	});

	it('scroll to keep the seat on the turn in the middle, where they still don’t fit', () => {
		const layout = seatLayout(12, 358);
		// Twelve narrow seats are 524 px: 166 more than the row shows.
		expect(centerOn(0, layout, 358, 166)).toBe(0);
		expect(centerOn(5, layout, 358, 166)).toBe(61);
		expect(centerOn(11, layout, 358, 166)).toBe(166);
	});
});
