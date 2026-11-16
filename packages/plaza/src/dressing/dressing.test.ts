import { describe, expect, it } from 'vitest';
import { onTable, TABLE } from '../layout';
import { tableOf } from '../tables';
import { placesOf, roundOf } from './dressing';

const DEG = Math.PI / 180;
const { seats } = tableOf('games');

describe('roundOf', () => {
	it("is 0 straight out from the table's middle, and grows toward +x", () => {
		expect(roundOf(onTable({ round: 0, out: 0.8 }))).toBeCloseTo(0);
		expect(roundOf(onTable({ round: 30, out: 0 }))).toBeCloseTo(30);
		expect(roundOf(onTable({ round: -75, out: 1 }))).toBeCloseTo(-75);
	});

	it("puts every seat round the table's curve, the row's two halves alike", () => {
		const rounds = seats.map(roundOf).sort((a, b) => a - b);
		for (const round of rounds) expect(Math.abs(round)).toBeLessThan(TABLE.sweep);
		rounds.forEach((round, i) => expect(round).toBeCloseTo(-(rounds[rounds.length - 1 - i] ?? 0)));
	});
});

describe('placesOf', () => {
	it("stands a prop on the table's top, turned with its curve there", () => {
		const [placed, ...more] = placesOf(
			{ kind: 'top', on: { round: 20, out: -0.1 }, turn: 0.3 },
			seats,
		);
		expect(more).toEqual([]);
		const { x, z } = onTable({ round: 20, out: -0.1 });
		expect(placed).toEqual({ x, y: TABLE.top, z, turn: 0.3 - 20 * DEG, seat: 0 });
	});

	it("stands one before each seat, in the seats' order, on the line from the table's centre to it", () => {
		const placed = placesOf({ kind: 'seats', out: 0.1 }, seats);
		expect(placed.map((p) => p.seat)).toEqual(seats.map((_, i) => i));
		placed.forEach((p, i) => {
			const seat = seats[i] ?? { x: 0, z: 0 };
			expect(p.y).toBe(TABLE.top);
			expect(Math.hypot(p.x - TABLE.centre.x, p.z - TABLE.centre.z)).toBeCloseTo(
				TABLE.radius + 0.1,
			);
			expect(roundOf(p)).toBeCloseTo(roundOf(seat));
			expect(p.turn).toBeCloseTo(-roundOf(seat) * DEG);
		});
	});

	it('moves each one `along` the curve, toward +x round it, by that many metres', () => {
		const middle = placesOf({ kind: 'seats', out: 0 }, seats);
		const along = placesOf({ kind: 'seats', out: 0, along: 0.2 }, seats);
		along.forEach((p, i) => {
			const from = middle[i] ?? p;
			// A short arc's length is about its chord's.
			expect(Math.hypot(p.x - from.x, p.z - from.z)).toBeCloseTo(0.2, 2);
			expect(roundOf(p)).toBeGreaterThan(roundOf(from));
		});
	});

	it('stands a prop at its spot in the plaza as given', () => {
		expect(placesOf({ kind: 'at', x: 1, y: 2, z: 3, turn: 0.5 }, seats)).toEqual([
			{ x: 1, y: 2, z: 3, turn: 0.5, seat: 0 },
		]);
		expect(placesOf({ kind: 'at', x: 1, y: 0, z: 3 }, seats)[0]?.turn).toBe(0);
	});
});
