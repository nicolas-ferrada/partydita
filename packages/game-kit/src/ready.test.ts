import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import { readyOf } from './ready';

const ANA = 'p-ana';
const BETO = 'p-beto';
const CARO = 'p-caro';
const DANI = 'p-dani';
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

describe('readyOf', () => {
	it('counts the people at the table who are here, and who of them is ready', () => {
		for (const bots of [true, false])
			expect(readyOf({ players, ready: [ANA, CARO] }, everyone, { bots })).toEqual({
				ready: 2,
				total: 4,
			});
	});

	it('counts the bots where the game’s bots say they’re ready too', () => {
		const seats = seatsOf([seat(ANA), seat(BETO), seat(CARO, { bot: true }), seat(DANI)]);
		expect(readyOf({ players, ready: [ANA, CARO] }, seats, { bots: true })).toEqual({
			ready: 2,
			total: 4,
		});
	});

	it('never counts a bot where the game’s bots never say it, which the room doesn’t wait for', () => {
		const seats = seatsOf([seat(ANA), seat(BETO), seat(CARO, { bot: true }), seat(DANI)]);
		expect(readyOf({ players, ready: [ANA, CARO] }, seats, { bots: false })).toEqual({
			ready: 1,
			total: 3,
		});
	});

	it('leaves out one who’s away, unless they said they’re ready first', () => {
		const seats = seatsOf([
			seat(ANA, { away: true }),
			seat(BETO),
			seat(CARO, { away: true }),
			seat(DANI),
		]);
		for (const bots of [true, false])
			expect(readyOf({ players, ready: [CARO] }, seats, { bots })).toEqual({ ready: 1, total: 3 });
	});

	it('leaves out one who left the room, the audience’s seat, and anyone ready who isn’t at the table', () => {
		const seats = seatsOf([seat(ANA), seat(BETO), seat(CARO)]);
		const view = { players: [...players, '@publico'], ready: [DANI, 'p-gone', ANA] };
		for (const bots of [true, false])
			expect(readyOf(view, seats, { bots })).toEqual({ ready: 1, total: 3 });
	});
});
