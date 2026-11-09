import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import { paceSummary } from './pace';
import { nameOf, pointsOf, sheetOf } from './points';
import type { KitTranslate } from './texts';

const kit = ((key: string, params?: Readonly<Record<string, string | number>>) =>
	[key, ...Object.values(params ?? {})].join(' ')) as KitTranslate;

describe('pointsOf', () => {
	it('says one point and many apart', () => {
		expect(pointsOf(kit, 1)).toBe('kit.point');
		expect(pointsOf(kit, 0)).toBe('kit.points 0');
		expect(pointsOf(kit, 12)).toBe('kit.points 12');
	});
});

describe('nameOf', () => {
	it('marks the player, and one who’s away', () => {
		expect(nameOf(kit, 'Ana')).toBe('Ana');
		expect(nameOf(kit, 'Ana', { you: true })).toBe('kit.you Ana');
		expect(nameOf(kit, 'Ana', { away: true })).toBe('kit.away Ana');
		expect(nameOf(kit, 'Ana', { you: true, away: true })).toBe('kit.away kit.you Ana');
	});
});

describe('sheetOf', () => {
	const seats: readonly GameSeat[] = [
		{ id: 'p-ana', name: 'Ana', avatar: null, bot: false, away: false },
		{ id: 'p-beto', name: 'Beto', avatar: 'fox', bot: false, away: true },
	];
	const who = {
		kit,
		you: 'p-beto',
		seatOf: (id: string) => seats.find((seat) => seat.id === id),
		nameOf: (id: string) =>
			id === AUDIENCE_SEAT ? 'The audience' : (seats.find((seat) => seat.id === id)?.name ?? '?'),
	};

	it('gives everyone’s row in the standings’ order: their seat, name with “(you)” and total', () => {
		const standings = [
			{ id: 'p-beto', total: 12, place: 1, tied: false },
			{ id: AUDIENCE_SEAT, total: 7, place: 2, tied: false },
			{ id: 'p-ana', total: 0, place: 3, tied: false },
		];
		expect(sheetOf(standings, who)).toEqual([
			{ id: 'p-beto', seat: seats[1], name: 'kit.you Beto', total: 12 },
			{ id: AUDIENCE_SEAT, seat: undefined, name: 'The audience', total: 7 },
			{ id: 'p-ana', seat: seats[0], name: 'Ana', total: 0 },
		]);
	});

	it('has no rows with no standings', () => {
		expect(sheetOf([], who)).toEqual([]);
	});
});

describe('paceSummary', () => {
	it('says the pace and about how long it plays, or that it’s custom', () => {
		expect(paceSummary(kit, { pace: 'normal', minutes: 8 })).toBe(
			'kit.paceIs kit.normal kit.minutes 8',
		);
		expect(paceSummary(kit, null)).toBe('kit.custom');
	});
});
