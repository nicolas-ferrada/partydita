import type { GameSeat } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, SEATS, VIEWS } from './fixtures';
import { readyOf, totalsBefore } from './result';

const seats = (list: readonly GameSeat[]) => {
	const byId = new Map(list.map((seat) => [seat.id, seat]));
	return (id: string): GameSeat | undefined => byId.get(id);
};

describe('a word’s result', () => {
	it('ranks each player from their total before the word, the server’s less what it gave them', () => {
		expect(totalsBefore(VIEWS.word_result, VIEWS.word_result.result)).toEqual({
			[ANA]: 1,
			[BETO]: 3,
			[CARO]: 0,
			[DANI]: 0,
		});
	});

	it('takes one the word gave nothing as they were, and leaves out who left the table', () => {
		const view = { ...VIEWS.word_result, players: [ANA, BETO, DANI] };
		const result = { ...VIEWS.word_result.result, points: { [BETO]: 6 } };
		expect(totalsBefore(view, result)).toEqual({ [ANA]: 4, [BETO]: 3, [DANI]: 1 });
	});

	it('counts who’s ready of those at the table who are here', () => {
		expect(readyOf(VIEWS.word_result, seats(SEATS))).toEqual({ ready: 1, total: 4 });
		expect(readyOf({ ...VIEWS.word_result, ready: [ANA, CARO] }, seats(SEATS))).toEqual({
			ready: 2,
			total: 4,
		});
	});

	it('counts bots, as they say they’re ready too', () => {
		const bots = SEATS.map((seat) => (seat.id === CARO ? { ...seat, bot: true } : seat));
		expect(readyOf(VIEWS.word_result, seats(bots)).total).toBe(4);
	});

	it('leaves out who’s away, ready or not, since the result doesn’t wait for them', () => {
		const away = SEATS.map((seat) =>
			seat.id === ANA || seat.id === DANI ? { ...seat, away: true } : seat,
		);
		expect(readyOf(VIEWS.word_result, seats(away))).toEqual({ ready: 0, total: 2 });
	});

	it('leaves out the audience’s seat, which never says it’s ready', () => {
		const view = {
			...VIEWS.word_result,
			players: [...VIEWS.word_result.players, AUDIENCE_SEAT],
		};
		expect(readyOf(view, seats(SEATS))).toEqual({ ready: 1, total: 4 });
	});
});
