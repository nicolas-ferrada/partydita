import type { GameSeat } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { hurries } from './hurry';

const seat = (id: string, { bot = false, away = false } = {}): GameSeat => ({
	id,
	name: id,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot,
	away,
});
const SEATS = new Map(
	[
		seat('a'),
		seat('b'),
		seat('c'),
		seat('d'),
		seat('bot', { bot: true }),
		seat('e', { away: true }),
	].map((s) => [s.id, s]),
);
const seatOf = (id: string) => SEATS.get(id);
const PLAYERS = ['a', 'b', 'c', 'd', 'bot', 'e'];

describe('a turn', () => {
	it('hurries once more than half of the persons here delivered', () => {
		expect(hurries(PLAYERS, ['a', 'b'], seatOf)).toBe(false);
		expect(hurries(PLAYERS, ['a', 'b', 'c'], seatOf)).toBe(true);
	});

	it('never counts the bots nor who’s away', () => {
		expect(hurries(PLAYERS, ['a', 'bot', 'e'], seatOf)).toBe(false);
	});
});
