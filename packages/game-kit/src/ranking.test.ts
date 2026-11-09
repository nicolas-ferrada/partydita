import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	podiumShows,
	rankedOf,
	standingsIn,
	totalsBefore,
	type PointsView,
	type Ranking,
} from './ranking';

const ANA = 'p-ana';
const BETO = 'p-beto';
const CARO = 'p-caro';
const DANI = 'p-dani';

describe('rankedOf', () => {
	const players = [ANA, BETO, CARO, DANI];

	it('ranks the players at the table, in the room’s order, and never one who left', () => {
		expect(rankedOf({ players, scores: { [ANA]: 3, 'p-gone': 9 } })).toEqual(players);
	});

	it('ranks the audience’s seat where the view seats it at the table, as one more', () => {
		const seated = [...players, AUDIENCE_SEAT];
		expect(rankedOf({ players: seated, scores: { [AUDIENCE_SEAT]: 5 } })).toEqual(seated);
		expect(rankedOf({ players, scores: { [AUDIENCE_SEAT]: 5 } })).toEqual(players);
	});

	it('ranks the audience’s seat after the players once it scored, where the view keeps it in the scores', () => {
		const inScores = { audience: 'scores' } as const;
		expect(rankedOf({ players, scores: { [ANA]: 3 } }, inScores)).toEqual(players);
		expect(rankedOf({ players, scores: { 'p-gone': 9, [AUDIENCE_SEAT]: 0 } }, inScores)).toEqual([
			...players,
			AUDIENCE_SEAT,
		]);
	});
});

describe('standingsIn', () => {
	const players = [ANA, BETO, CARO];
	const placesOf = (...args: Parameters<typeof standingsIn>) =>
		standingsIn(...args).map(({ id, total, place }) => [id, total, place]);

	it('orders the players by the server’s totals, leaving out who left, whose points the view keeps', () => {
		const scores = { [ANA]: 3, [BETO]: 5, [CARO]: 1, 'p-gone': 9 };
		expect(placesOf({ players, scores, winners: [] })).toEqual([
			[BETO, 5, 1],
			[ANA, 3, 2],
			[CARO, 1, 3],
		]);
	});

	it('gives a player with no total yet none', () => {
		expect(placesOf({ players, scores: { [BETO]: 2 }, winners: [] })).toEqual([
			[BETO, 2, 1],
			[ANA, 0, 2],
			[CARO, 0, 2],
		]);
	});

	it('puts a broken tie’s winners first, alone in the first place', () => {
		const scores = { [ANA]: 30, [BETO]: 30, [CARO]: 10, 'p-gone': 90 };
		expect(placesOf({ players, scores, winners: [BETO] })).toEqual([
			[BETO, 30, 1],
			[ANA, 30, 2],
			[CARO, 10, 3],
		]);
	});

	it('shares the first place among the winners of a shared victory', () => {
		const scores = { [ANA]: 30, [BETO]: 30, [CARO]: 10 };
		expect(placesOf({ players, scores, winners: [ANA, BETO] })).toEqual([
			[ANA, 30, 1],
			[BETO, 30, 1],
			[CARO, 10, 3],
		]);
	});

	it('ranks the audience’s seat as the view has it: at the table, or in the scores once it scored', () => {
		const scores = { [ANA]: 5, [BETO]: 0, [CARO]: 1, [AUDIENCE_SEAT]: 12 };
		const audience = [[AUDIENCE_SEAT, 12, 1]];
		const rest = [
			[ANA, 5, 2],
			[CARO, 1, 3],
			[BETO, 0, 4],
		];
		const view = { players, scores, winners: [AUDIENCE_SEAT] };
		expect(placesOf(view, { audience: 'scores' })).toEqual([...audience, ...rest]);
		expect(placesOf({ ...view, players: [...players, AUDIENCE_SEAT] })).toEqual([
			...audience,
			...rest,
		]);
		expect(placesOf(view)).toEqual([
			[ANA, 5, 1],
			[CARO, 1, 2],
			[BETO, 0, 3],
		]);
	});

	it('orders equal totals as the game says, as by more right answers, each still sharing its place', () => {
		const scores = { [ANA]: 20, [BETO]: 20, [CARO]: 20, [DANI]: 5 };
		const view = { players: [ANA, BETO, CARO, DANI], scores, winners: [CARO] };
		expect(placesOf(view, { order: [CARO, BETO, DANI, ANA] })).toEqual([
			[CARO, 20, 1],
			[BETO, 20, 2],
			[ANA, 20, 2],
			[DANI, 5, 4],
		]);
	});
});

describe('totalsBefore', () => {
	const ids = [ANA, BETO, CARO, DANI, AUDIENCE_SEAT];

	it('takes what the round gave each one ranked off the server’s totals, the audience’s seat included', () => {
		const scores = {
			[ANA]: 31,
			[BETO]: 47,
			[CARO]: 9,
			[DANI]: 0,
			[AUDIENCE_SEAT]: 13,
			'p-gone': 8,
		};
		const points = { [ANA]: 6, [BETO]: 17, [CARO]: 0, [AUDIENCE_SEAT]: 13, 'p-gone': 8 };
		expect(totalsBefore(ids, { scores }, { points })).toEqual({
			[ANA]: 25,
			[BETO]: 30,
			[CARO]: 9,
			[DANI]: 0,
			[AUDIENCE_SEAT]: 0,
		});
	});

	it('counts one the view has no total or points for as none, and never reads Object’s own keys', () => {
		expect(totalsBefore(['constructor', ANA], { scores: { [ANA]: 4 } }, { points: {} })).toEqual({
			constructor: 0,
			[ANA]: 4,
		});
	});
});

describe('podiumShows', () => {
	type Over = PointsView & { readonly endReason: string };
	const over: Over = {
		players: [ANA, BETO, CARO],
		scores: { [ANA]: 4, [BETO]: 3, [CARO]: 0 },
		winners: [ANA],
		endReason: 'completed',
	};
	const shows = (view: Over, ranking: Ranking = {}): boolean =>
		podiumShows(view, standingsIn(view, ranking));

	it('stands the best on a podium where the server names winners among more than one', () => {
		expect(shows(over)).toBe(true);
		expect(shows({ ...over, winners: [ANA, BETO] })).toBe(true);
	});

	it('has no podium of zeros, where the server names no winners as nobody scored', () => {
		expect(shows({ ...over, scores: {}, winners: [] })).toBe(false);
	});

	it('has no podium for one alone, and counts the audience’s seat once it’s ranked', () => {
		const alone = { ...over, players: [BETO], winners: [BETO] };
		expect(shows(alone)).toBe(false);
		const audience = { ...alone, scores: { [BETO]: 3, [AUDIENCE_SEAT]: 1 } };
		expect(shows(audience, { audience: 'scores' })).toBe(true);
	});

	it('has no podium where the game ended for too few players', () => {
		expect(shows({ ...over, endReason: 'not_enough_players' })).toBe(false);
	});
});
