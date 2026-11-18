import { describe, expect, it } from 'vitest';
import type { Members, PlazaMember } from './members';
import { TABLES } from './tables';
import { createTestRoom } from './testRoom';
import type { Walk } from './walk';

/** Members that only record what they're told. */
function recording() {
	const set: [string, PlazaMember][] = [];
	const moved: [string, Walk][] = [];
	const members: Members = {
		set: (id, member) => set.push([id, member]),
		move: (id, walk) => moved.push([id, walk]),
		remove: () => {},
		each: () => {},
		avatarOf: () => undefined,
		givesUpSeat: () => false,
		order: () => {},
		step: () => {},
	};
	return { members, set, moved };
}

describe('createTestRoom', () => {
	it('adds a member for each name, and moves them every way a player does', () => {
		const { members, set, moved } = recording();
		const room = createTestRoom({
			members,
			names: ['Ana', 'Beto', 'Caro', 'Dani'],
			tables: TABLES,
			taken: () => false,
		});
		expect(set.slice(0, 4).map(([, m]) => m.name)).toEqual(['Ana', 'Beto', 'Caro', 'Dani']);
		// A walk takes a moment to arrive.
		expect(moved).toHaveLength(0);
		for (let t = 0; t < 120; t += 1 / 30) room.step(1 / 30);
		const ids = new Set(moved.map(([id]) => id));
		expect(ids.size).toBe(4);
		const kinds = new Set(moved.map(([, walk]) => walk.kind));
		expect([...kinds].sort()).toEqual(['sitting', 'standing', 'steered', 'walking']);
		expect(set.some(([, m]) => m.away)).toBe(true);
	});

	it('sits no member in a seat someone in the plaza holds', () => {
		const { members, moved } = recording();
		const held = TABLES.flatMap((t) => t.seats.slice(0, -1));
		const room = createTestRoom({
			members,
			names: ['Ana', 'Beto', 'Caro', 'Dani'],
			tables: TABLES,
			taken: (seat) => held.includes(seat),
		});
		for (let t = 0; t < 120; t += 1 / 30) room.step(1 / 30);
		for (const [, walk] of moved) {
			if (walk.kind !== 'sitting') continue;
			const table = TABLES.find((x) => x.id === walk.seat.table);
			expect(walk.seat.seat).toBe((table?.seats.length ?? 0) - 1);
		}
	});
});
