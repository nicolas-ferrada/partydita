import type { Walk } from '@partydita/plaza';
import { buildWalk } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fromRoomWalk, toRoomWalk } from './walkWire';

const AT = { x: 1.234, z: -5.678 };

describe('toRoomWalk', () => {
	it('sends where the player stands, and nothing besides', () => {
		expect(toRoomWalk({ kind: 'standing', at: AT })).toEqual({ pos: [1.234, -5.678] });
	});

	it('sends which way the player faces where they stand, in the same degrees', () => {
		expect(toRoomWalk({ kind: 'standing', at: AT, facing: 271.6 })).toEqual({
			pos: [1.234, -5.678],
			face: 271.6,
		});
	});

	it('sends where a tap walks them to', () => {
		expect(toRoomWalk({ kind: 'walking', at: AT, to: { x: 3, z: 4 } })).toEqual({
			pos: [1.234, -5.678],
			to: [3, 4],
		});
	});

	it('sends the heading they are steered toward, in the same degrees', () => {
		expect(toRoomWalk({ kind: 'steered', at: AT, heading: 271.6 })).toEqual({
			pos: [1.234, -5.678],
			dir: 271.6,
		});
	});

	it('sends the seat with where the player is as they head there', () => {
		const seat = { table: 'games', seat: 3 } as const;
		expect(toRoomWalk({ kind: 'sitting', at: AT, seat })).toEqual({
			pos: [1.234, -5.678],
			sit: { table: 'games', seat: 3 },
		});
	});

	it('gives a walk the room takes, once built', () => {
		const walks: Walk[] = [
			{ kind: 'standing', at: AT },
			{ kind: 'standing', at: AT, facing: 359.7 },
			{ kind: 'walking', at: AT, to: { x: 3, z: 4 } },
			{ kind: 'steered', at: AT, heading: 359.7 },
			{ kind: 'sitting', at: AT, seat: { table: 'games', seat: 0 } },
		];
		for (const walk of walks) expect(buildWalk(toRoomWalk(walk))).not.toBeNull();
	});
});

describe('fromRoomWalk', () => {
	it('reads a member standing, walking, steered or sitting', () => {
		expect(fromRoomWalk({ pos: [1, 2] })).toEqual({ kind: 'standing', at: { x: 1, z: 2 } });
		expect(fromRoomWalk({ pos: [1, 2], face: 180 })).toEqual({
			kind: 'standing',
			at: { x: 1, z: 2 },
			facing: 180,
		});
		expect(fromRoomWalk({ pos: [1, 2], to: [3, 4] })).toEqual({
			kind: 'walking',
			at: { x: 1, z: 2 },
			to: { x: 3, z: 4 },
		});
		expect(fromRoomWalk({ pos: [1, 2], dir: 90 })).toEqual({
			kind: 'steered',
			at: { x: 1, z: 2 },
			heading: 90,
		});
		expect(fromRoomWalk({ pos: [1, 2], sit: { table: 'games', seat: 5 } })).toEqual({
			kind: 'sitting',
			at: { x: 1, z: 2 },
			seat: { table: 'games', seat: 5 },
		});
	});

	it('leaves a member at a table this app does not have standing where they are', () => {
		// A newer app's, and an older app's, from before every game was played at one table.
		for (const table of ['bingo', 'impostor', 'tutti', 'trivia', 'twentyOne'])
			expect(fromRoomWalk({ pos: [1, 2], sit: { table, seat: 0 } }), table).toEqual({
				kind: 'standing',
				at: { x: 1, z: 2 },
			});
	});

	it('ignores what a message carries besides the walk', () => {
		const message = { t: 'walk', id: 'p-1', pos: [1, 2], to: [3, 4], at: 99 } as const;
		expect(fromRoomWalk(message)).toEqual({
			kind: 'walking',
			at: { x: 1, z: 2 },
			to: { x: 3, z: 4 },
		});
	});

	it('reads back what it sent', () => {
		const walks: Walk[] = [
			{ kind: 'sitting', at: AT, seat: { table: 'games', seat: 2 } },
			{ kind: 'standing', at: AT, facing: 45 },
		];
		for (const walk of walks) expect(fromRoomWalk(toRoomWalk(walk))).toEqual(walk);
	});
});
