import { AUDIENCE_SEAT, type Character } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import { paceSummary } from './pace';
import { nameOf, namesOf, pointsOf, sheetOf } from './points';
import type { KitTranslate } from './texts';

// What every seat here wears, which none of these draws.
const LOOK: Character = { body: 'pink', accessory: 'none', accent: 'pink' };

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

describe('namesOf', () => {
	const seated: readonly GameSeat[] = [
		{ id: 'p-ana', name: 'Ana', avatar: null, character: LOOK, bot: false, away: false },
		{ id: 'p-beto', name: 'Beto', avatar: 'fox', character: LOOK, bot: false, away: false },
		{ id: 'p-caro', name: 'Caro', avatar: null, character: LOOK, bot: false, away: true },
	];
	const screenOf = (seats: readonly GameSeat[]) => ({
		you: 'p-beto',
		seats: new Map(seats.map((seat) => [seat.id, seat])),
	});

	it('names one at the table by their seat’s name, and marks none of it', () => {
		const names = namesOf(kit, () => screenOf(seated));
		expect(names.nameOf('p-ana')).toBe('Ana');
		expect(names.labelOf('p-ana')).toBe('Ana');
	});

	it('marks the player themself in the list, never in their name', () => {
		const names = namesOf(kit, () => screenOf(seated));
		expect(names.nameOf('p-beto')).toBe('Beto');
		expect(names.labelOf('p-beto')).toBe('kit.you Beto');
	});

	it('marks one who’s away in the list, unless the list leaves it out', () => {
		const names = namesOf(kit, () => screenOf(seated));
		expect(names.nameOf('p-caro')).toBe('Caro');
		expect(names.labelOf('p-caro')).toBe('kit.away Caro');
		expect(names.labelOf('p-caro', { away: false })).toBe('Caro');
	});

	it('names the audience’s seat as the audience', () => {
		const names = namesOf(kit, () => screenOf(seated));
		expect(names.nameOf(AUDIENCE_SEAT)).toBe('scoreboard.audience');
		expect(names.labelOf(AUDIENCE_SEAT)).toBe('scoreboard.audience');
	});

	it('names the audience’s seat as the player’s, “(you)”, where they’re in the audience', () => {
		const names = namesOf(kit, () => ({ ...screenOf(seated), you: AUDIENCE_SEAT }));
		expect(names.nameOf(AUDIENCE_SEAT)).toBe('scoreboard.audience');
		expect(names.labelOf(AUDIENCE_SEAT)).toBe('kit.you scoreboard.audience');
		expect(names.labelOf('p-beto')).toBe('Beto');
	});

	it('names one who left as such', () => {
		const names = namesOf(kit, () => screenOf(seated));
		expect(names.nameOf('p-gone')).toBe('scoreboard.gone');
		expect(names.labelOf('p-gone')).toBe('scoreboard.gone');
	});

	it('reads the screen as it stands when asked', () => {
		let screen = screenOf(seated);
		const names = namesOf(kit, () => screen);
		screen = { ...screenOf(seated.filter(({ id }) => id !== 'p-ana')), you: 'p-caro' };
		expect(names.nameOf('p-ana')).toBe('scoreboard.gone');
		expect(names.labelOf('p-beto')).toBe('Beto');
		expect(names.labelOf('p-caro')).toBe('kit.away kit.you Caro');
	});
});

describe('sheetOf', () => {
	const seats: readonly GameSeat[] = [
		{ id: 'p-ana', name: 'Ana', avatar: null, character: LOOK, bot: false, away: false },
		{ id: 'p-beto', name: 'Beto', avatar: 'fox', character: LOOK, bot: false, away: true },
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

	it('names the audience’s seat “(you)” on the sheet of someone in the audience', () => {
		const standings = [
			{ id: AUDIENCE_SEAT, total: 7, place: 1, tied: false },
			{ id: 'p-beto', total: 3, place: 2, tied: false },
		];
		expect(sheetOf(standings, { ...who, you: AUDIENCE_SEAT })).toEqual([
			{ id: AUDIENCE_SEAT, seat: undefined, name: 'kit.you The audience', total: 7 },
			{ id: 'p-beto', seat: seats[1], name: 'Beto', total: 3 },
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
