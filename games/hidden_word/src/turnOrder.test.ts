import { readHiddenWordGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, VIEWS } from './fixtures';
import { centerOn, seatLayout, seatScale, turnOrderOf } from './turnOrder';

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

describe('the turn order’s size', () => {
	it('is twice a full table’s with up to four at the word', () => {
		expect([1, 2, 3, 4].map(seatScale)).toEqual([2, 2, 2, 2]);
	});

	it('steps down by an eighth for each one more, to a full table’s from twelve', () => {
		expect([5, 6, 8, 10, 11].map(seatScale)).toEqual([1.875, 1.75, 1.5, 1.25, 1.125]);
		expect([12, 13, 16].map(seatScale)).toEqual([1, 1, 1]);
	});
});

describe('the turn order’s seats', () => {
	// At a full table, as before the size followed the count.
	const FULL = { seat: 56, face: 26, turnFace: 34, name: 13 };

	it('with three, are twice as big as at a full table, faces and seats, the names bigger too', () => {
		const three = { narrow: false, seat: 112, face: 52, turnFace: 68, name: 17, gap: 0, step: 128 };
		expect(seatLayout(3, undefined)).toEqual(three);
		// A computer's game column.
		expect(seatLayout(3, 736)).toEqual(three);
		// Never bigger than the count says, however wide the row.
		expect(seatLayout(3, 2000)).toEqual(three);
	});

	it('are roomy, with an arrow between each two, where they all fit', () => {
		expect(seatLayout(12, 848)).toEqual({ narrow: false, ...FULL, gap: 0, step: 72 });
		// Eight, half as big again as at a full table, where they fit with their arrows.
		expect(seatLayout(8, 800)).toEqual({
			narrow: false,
			seat: 84,
			face: 39,
			turnFace: 51,
			name: 15,
			gap: 0,
			step: 100,
		});
	});

	it('narrow, with no arrows, where they don’t, a gap between each two that the row sets', () => {
		expect(seatLayout(12, 736)).toEqual({ narrow: true, ...FULL, gap: 4, step: 60 });
		// Three on a phone, 358 px inside its padding: as big as the count says, but no arrows.
		expect(seatLayout(3, 358)).toMatchObject({ narrow: true, seat: 112, face: 52, turnFace: 68 });
	});

	it('narrow to fit the row before it scrolls, their faces and names following the seat', () => {
		expect(seatLayout(4, 358)).toEqual({
			narrow: true,
			seat: 86.5,
			face: 40,
			turnFace: 53,
			name: 15,
			gap: 4,
			step: 90.5,
		});
	});

	it('narrow down to the seat that still holds the framed avatar on the turn, smaller', () => {
		const small = { face: 24, turnFace: 30, name: 13 };
		expect(seatLayout(8, 358)).toMatchObject({ seat: 41.25, ...small, step: 45.25 });
		expect(seatLayout(12, 358)).toMatchObject({ seat: 40, ...small, step: 44 });
	});

	it('scroll to keep the seat on the turn in the middle, where they still don’t fit', () => {
		const layout = seatLayout(12, 358);
		// Twelve narrow seats are 524 px: 166 more than the row shows.
		expect(centerOn(0, layout, 358, 166)).toBe(0);
		expect(centerOn(5, layout, 358, 166)).toBe(61);
		expect(centerOn(11, layout, 358, 166)).toBe(166);
	});
});
