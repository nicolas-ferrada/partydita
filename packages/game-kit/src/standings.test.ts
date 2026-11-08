import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { standingsOf } from './standings';

const PLAYERS = ['p-ana', 'p-beto', 'p-caro', 'p-dani'];

describe('standingsOf', () => {
	it('orders the totals as the server counts them, equal ones sharing a place', () => {
		const totals = {
			'p-dani': 3,
			'p-ana': 5,
			'p-gone': 4,
			'p-beto': 4,
			'p-caro': 5,
			[AUDIENCE_SEAT]: 1,
		};
		expect(standingsOf(totals, PLAYERS)).toEqual([
			{ id: 'p-ana', total: 5, place: 1, tied: true },
			{ id: 'p-caro', total: 5, place: 1, tied: true },
			{ id: 'p-beto', total: 4, place: 3, tied: true },
			{ id: 'p-gone', total: 4, place: 3, tied: true },
			{ id: 'p-dani', total: 3, place: 5, tied: false },
			{ id: AUDIENCE_SEAT, total: 1, place: 6, tied: false },
		]);
	});

	it('keeps those who left and the audience’s seat, in the order the totals list them', () => {
		const totals = { 'p-gone': 2, [AUDIENCE_SEAT]: 2, 'p-left': 2, 'p-ana': 2 };
		expect(standingsOf(totals, PLAYERS).map(({ id }) => id)).toEqual([
			'p-ana',
			'p-gone',
			AUDIENCE_SEAT,
			'p-left',
		]);
		expect(standingsOf(totals, PLAYERS).every(({ place, tied }) => place === 1 && tied)).toBe(true);
	});

	it('never changes a total: the server’s numbers come out as they went in', () => {
		const totals = { 'p-ana': 0, 'p-beto': 12, 'p-caro': 0.5 };
		const rows = standingsOf(totals, PLAYERS);
		expect(Object.fromEntries(rows.map(({ id, total }) => [id, total]))).toEqual(totals);
		expect(rows.map(({ place }) => place)).toEqual([1, 2, 3]);
	});

	it('orders twelve, with no one tied and with everyone tied', () => {
		const twelve = Array.from({ length: 12 }, (_, i) => `p-${i}`);
		const apart = Object.fromEntries(twelve.map((id, i) => [id, i]));
		const rows = standingsOf(apart, twelve);
		expect(rows.map(({ id }) => id)).toEqual([...twelve].reverse());
		expect(rows.map(({ place }) => place)).toEqual(twelve.map((_, i) => i + 1));
		expect(rows.some(({ tied }) => tied)).toBe(false);
		const level = Object.fromEntries(twelve.map((id) => [id, 7]));
		expect(standingsOf(level, twelve).map(({ id, place }) => [id, place])).toEqual(
			twelve.map((id) => [id, 1]),
		);
	});

	it('has no rows with no totals, as when the host ended the game', () => {
		expect(standingsOf({}, PLAYERS)).toEqual([]);
	});
});

describe('standingsOf, with the winners the game names', () => {
	it('puts the winners of a broken tie first, alone in the first place', () => {
		const totals = { 'p-ana': 5, 'p-beto': 5, 'p-caro': 3 };
		expect(standingsOf(totals, PLAYERS, ['p-beto'])).toEqual([
			{ id: 'p-beto', total: 5, place: 1, tied: false },
			{ id: 'p-ana', total: 5, place: 2, tied: false },
			{ id: 'p-caro', total: 3, place: 3, tied: false },
		]);
	});

	it('keeps a shared win shared', () => {
		const totals = { 'p-ana': 5, 'p-beto': 5, 'p-caro': 3 };
		expect(standingsOf(totals, PLAYERS, ['p-ana', 'p-beto']).map(({ place }) => place)).toEqual([
			1, 1, 3,
		]);
	});

	it('ignores a winner below the best total', () => {
		const totals = { 'p-ana': 5, 'p-beto': 4 };
		expect(standingsOf(totals, PLAYERS, ['p-beto'])).toEqual(standingsOf(totals, PLAYERS));
	});
});
