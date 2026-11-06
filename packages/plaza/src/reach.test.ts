import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { IMPOSTOR } from './layout';
import { distanceTo, REACH, tableNear } from './reach';
import { TABLES, tableOf } from './tables';

describe('distanceTo', () => {
	it("is the distance to a circle's edge, and 0 within it", () => {
		const circle = { kind: 'circle', x: 0, z: 0, r: 1 } as const;
		expect(distanceTo(circle, 3, 0)).toBeCloseTo(2);
		expect(distanceTo(circle, 0.5, 0)).toBe(0);
	});

	it("is the distance to a rectangle's side or corner, and 0 within it", () => {
		const rect = { kind: 'rect', x: 0, z: 0, hx: 2, hz: 1 } as const;
		expect(distanceTo(rect, 0, 3)).toBeCloseTo(2);
		expect(distanceTo(rect, 5, 5)).toBeCloseTo(5);
		expect(distanceTo(rect, 1, 0.5)).toBe(0);
	});
});

describe('tableNear', () => {
	it('is the table within reach of its edge', () => {
		const table = tableOf('impostor').footprint;
		if (table.kind !== 'circle') throw new Error("The Impostor's table is round");
		const edge = IMPOSTOR.x + table.r;
		expect(tableNear(TABLES, edge + REACH - 0.1, IMPOSTOR.z)).toBe('impostor');
		expect(tableNear(TABLES, edge + REACH + 0.1, IMPOSTOR.z)).toBeNull();
	});

	it('is none where the player starts', () => {
		expect(tableNear(TABLES, PLAYER_START.x, PLAYER_START.z)).toBeNull();
	});

	it('is the nearest of two tables within reach', () => {
		const tables = [
			{ ...tableOf('impostor'), footprint: { kind: 'circle', x: 0, z: 0, r: 1 } as const },
			{ ...tableOf('tutti'), footprint: { kind: 'circle', x: 3, z: 0, r: 1 } as const },
		];
		expect(tableNear(tables, 1.4, 0)).toBe('impostor');
		expect(tableNear(tables, 1.6, 0)).toBe('tutti');
	});
});
