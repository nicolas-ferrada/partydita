// 21's hand as the secret card fans it: as big as the room lets it be, up to the widest asked for,
// overlapping as the row does, turned a little apart, the middle upright.
import { describe, expect, it } from 'vitest';
import { fanOf } from './fan';
import { cardHeight, cardLeft } from './row';

const ROOM = { width: 130, height: 64 };

/** How far apart two cards lie, along the fan, for cards `width` wide. */
const stepOf = (width: number): number => cardLeft(1, width, true);

describe('fanOf', () => {
	it('fans nothing with no cards, or no room', () => {
		expect(fanOf(0, ROOM, 60).cards).toEqual([]);
		expect(fanOf(3, { width: 0, height: 64 }, 60).width).toBe(0);
		expect(fanOf(3, { width: 130, height: -4 }, 60).width).toBe(0);
	});

	it('fits the room, every card in it', () => {
		for (const count of [1, 2, 3, 4, 5, 7, 11]) {
			for (const room of [ROOM, { width: 200, height: 96 }, { width: 60, height: 120 }]) {
				const fan = fanOf(count, room, 60);
				const at = `${count} in ${room.width}×${room.height}`;
				expect(fan.cards, at).toHaveLength(count);
				expect(fan.box.width, at).toBeLessThanOrEqual(room.width);
				expect(fan.box.height, at).toBeLessThanOrEqual(room.height);
				expect(Math.min(...fan.cards.map((card) => card.left)), at).toBeGreaterThanOrEqual(0);
				expect(Math.min(...fan.cards.map((card) => card.top)), at).toBeGreaterThanOrEqual(0);
			}
		}
	});

	it('is as big as the room lets it be, by its height or its width', () => {
		const tall = fanOf(3, { width: 400, height: 64 }, 200);
		expect(tall.box.height).toBeCloseTo(64, 1);
		const wide = fanOf(3, { width: 100, height: 400 }, 200);
		expect(wide.box.width).toBeCloseTo(100, 1);
	});

	it('is never wider than the widest asked for, however big the room', () => {
		expect(fanOf(2, { width: 1000, height: 1000 }, 60).width).toBe(60);
	});

	it('lays its cards at the widest while its room isn’t known yet', () => {
		expect(fanOf(3, { width: Infinity, height: Infinity }, 60).width).toBe(60);
	});

	it('overlaps them as the row does, each card a step on from the last', () => {
		const fan = fanOf(4, { width: 1000, height: 1000 }, 50);
		const lefts = fan.cards.map((card) => card.left);
		for (let index = 1; index < lefts.length; index++) {
			expect(lefts[index]! - lefts[index - 1]!).toBeCloseTo(stepOf(50), 1);
		}
	});

	it('turns them a little apart, the middle upright, the outer ones no more than 12 degrees', () => {
		expect(fanOf(1, ROOM, 60).cards[0]?.angle).toBe(0);
		expect(fanOf(3, ROOM, 60).cards.map((card) => card.angle)).toEqual([-6, 0, 6]);
		expect(fanOf(2, ROOM, 60).cards.map((card) => card.angle)).toEqual([-3, 3]);
		const many = fanOf(9, ROOM, 60).cards.map((card) => card.angle);
		expect(many[0]).toBe(-12);
		expect(many.at(-1)).toBe(12);
		expect(many[4]).toBe(0);
	});

	it('gives the cards a playing card’s shape, its height for its width', () => {
		const fan = fanOf(1, { width: 1000, height: 1000 }, 40);
		expect(fan.box).toEqual({ width: 40, height: cardHeight(40) });
	});
});
