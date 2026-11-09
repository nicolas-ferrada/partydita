import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, VIEWS } from './fixtures';
import { standingsIn } from './ranked';

describe('who’s ranked', () => {
	it('is everyone at the table, by the server’s totals, most first', () => {
		expect(standingsIn(VIEWS.turn).map(({ id, total, place }) => [id, total, place])).toEqual([
			[ANA, 4, 1],
			[BETO, 3, 2],
			[CARO, 2, 3],
			[DANI, 1, 4],
		]);
	});

	it('leaves out who left the table, whose points the view keeps', () => {
		const left = { ...VIEWS.turn, players: [ANA, BETO, DANI] };
		expect(standingsIn(left).map(({ id }) => id)).toEqual([ANA, BETO, DANI]);
	});

	it('takes the audience’s seat where it’s at the table, as one more', () => {
		const seated = {
			...VIEWS.turn,
			players: [...VIEWS.turn.players, AUDIENCE_SEAT],
			scores: { ...VIEWS.turn.scores, [AUDIENCE_SEAT]: 5 },
		};
		expect(standingsIn(seated)[0]?.id).toBe(AUDIENCE_SEAT);
	});

	it('puts the winners the server names first, alone, where it broke a tie', () => {
		const tied = { ...VIEWS.turn, scores: { ...VIEWS.turn.scores, [CARO]: 4 }, winners: [CARO] };
		expect(standingsIn(tied).map(({ id, place }) => [id, place])).toEqual([
			[CARO, 1],
			[ANA, 2],
			[BETO, 3],
			[DANI, 4],
		]);
	});
});
