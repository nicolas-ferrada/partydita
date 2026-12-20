import type { GameSeat } from '@partydita/game-kit';
import type { DoodleStep } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { likeable, likes } from './likes';

const seat = (id: string, bot = false): GameSeat => ({
	id,
	name: id,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot,
	away: false,
});
const SEATS = new Map([seat('p-me'), seat('p-sol'), seat('@bot:1', true)].map((s) => [s.id, s]));
const seatOf = (id: string) => SEATS.get(id);
const by = (who: string | null, filled = false): DoodleStep => ({
	kind: 'drawing',
	by: who,
	filled,
	drawing: '0:1',
	hidden: false,
});

describe('a "me encanta"', () => {
	it('is a seated person’s, never the audience’s nor one who watches', () => {
		expect(likes({ watching: false, inAudience: false })).toBe(true);
		expect(likes({ watching: true, inAudience: false })).toBe(false);
		expect(likes({ watching: false, inAudience: true })).toBe(false);
	});

	it('goes to another person’s own step', () => {
		expect(likeable(by('p-sol'), 'p-me', seatOf)).toBe(true);
		expect(likeable(by('p-gone'), 'p-me', seatOf)).toBe(true);
	});

	it('never goes to the player’s own, a bot’s, the game’s or a filled one', () => {
		expect(likeable(by('p-me'), 'p-me', seatOf)).toBe(false);
		expect(likeable(by('@bot:1'), 'p-me', seatOf)).toBe(false);
		expect(likeable(by(null), 'p-me', seatOf)).toBe(false);
		expect(likeable(by('p-sol', true), 'p-me', seatOf)).toBe(false);
	});

	it('never goes to a drawing the host hid', () => {
		const hidden: DoodleStep = {
			kind: 'drawing',
			by: 'p-sol',
			filled: false,
			drawing: null,
			hidden: true,
		};
		expect(likeable(hidden, 'p-me', seatOf)).toBe(false);
	});
});
