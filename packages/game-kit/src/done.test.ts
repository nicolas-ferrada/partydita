import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import { doneOf } from './done';

const ANA = 'p-ana';
const BETO = 'p-beto';
const CARO = 'p-caro';
const DANI = 'p-dani';
const AUDIENCE = '@publico';
const players = [ANA, BETO, CARO, DANI];

const seat = (id: string, extra: Partial<GameSeat> = {}): GameSeat => ({
	id,
	name: id,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
	...extra,
});

const seatsOf =
	(seats: readonly GameSeat[]) =>
	(id: string): GameSeat | undefined =>
		seats.find((one) => one.id === id);

const everyone = seatsOf(players.map((id) => seat(id)));

describe('doneOf', () => {
	it('shows who did it in the view’s order, and how many of those at the table', () => {
		expect(doneOf({ players, done: [CARO, ANA] }, everyone)).toEqual({
			by: [CARO, ANA],
			count: { ready: 2, total: 4 },
		});
	});

	it('never waits on one who’s away and hasn’t done it', () => {
		const seats = seatsOf([seat(ANA), seat(BETO, { away: true }), seat(CARO), seat(DANI)]);
		expect(doneOf({ players, done: [ANA] }, seats)).toEqual({
			by: [ANA],
			count: { ready: 1, total: 3 },
		});
	});

	it('keeps one who did it and then stepped away, in the row and the count', () => {
		const seats = seatsOf([seat(ANA), seat(BETO, { away: true }), seat(CARO), seat(DANI)]);
		expect(doneOf({ players, done: [BETO, ANA] }, seats)).toEqual({
			by: [BETO, ANA],
			count: { ready: 2, total: 4 },
		});
	});

	it('counts a bot, which does it as a player does', () => {
		const seats = seatsOf([seat(ANA), seat(BETO), seat(CARO, { bot: true }), seat(DANI)]);
		expect(doneOf({ players, done: [CARO] }, seats)).toEqual({
			by: [CARO],
			count: { ready: 1, total: 4 },
		});
	});

	it('leaves out the audience’s seat, and one who left the room, which have no seat at the table', () => {
		const seats = seatsOf([seat(ANA), seat(BETO), seat(CARO)]);
		const view = { players: [...players, AUDIENCE], done: [AUDIENCE, DANI, ANA, 'p-gone'] };
		expect(doneOf(view, seats)).toEqual({ by: [ANA], count: { ready: 1, total: 3 } });
	});

	it('never reads more done than it counts, with everyone away but those who did it', () => {
		const seats = seatsOf(players.map((id) => seat(id, { away: true })));
		const row = doneOf({ players, done: [DANI, BETO, ANA] }, seats);
		expect(row.count).toEqual({ ready: 3, total: 3 });
		expect(row.by).toHaveLength(row.count.ready);
	});
});
