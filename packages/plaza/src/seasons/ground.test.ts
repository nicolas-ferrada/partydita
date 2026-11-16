import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { createNavGrid } from '../nav/grid';
import { BOUNDS, createPlazaGrid, OBSTACLES } from '../nav/walkable';
import { TABLES } from '../tables';
import { groundOf } from './ground';
import { GIFTS_REACH, SEASONS, TREE_REACH, type SeasonPiece } from './seasons';

const tree: SeasonPiece = { piece: { kind: 'tree', at: { x: 1, z: 2 }, colors: [] }, low: true };
const gifts: SeasonPiece = { piece: { kind: 'gifts', at: { x: -3, z: 4 }, turn: 0 }, low: true };
const lights: SeasonPiece = { piece: { kind: 'lights', over: 'houses', colors: [] }, low: false };

describe('groundOf', () => {
	it("takes the ground under a tree's boughs and a pile of gifts, and none for the rest", () => {
		expect(groundOf([tree, lights, gifts])).toEqual([
			{ kind: 'circle', x: 1, z: 2, r: TREE_REACH },
			{ kind: 'circle', x: -3, z: 4, r: GIFTS_REACH },
		]);
		expect(groundOf([lights])).toEqual([]);
	});
});

describe("each season's ground in the plaza", () => {
	for (const season of SEASONS) {
		const ground = groundOf(season.pieces);

		it(`stands ${season.id}'s pieces on the paving, clear of what stands there already`, () => {
			// What the plaza's own obstacles cover, without the room kept round them for walking.
			const taken = createNavGrid(BOUNDS, OBSTACLES, 0, 0.05);
			for (const spot of ground) {
				if (spot.kind !== 'circle') continue;
				for (let r = 0; r <= spot.r; r += spot.r / 4) {
					for (let a = 0; a < 360; a += 15) {
						const x = spot.x + r * Math.cos((a * Math.PI) / 180);
						const z = spot.z + r * Math.sin((a * Math.PI) / 180);
						expect(taken.isFree(x, z), `${x}, ${z}`).toBe(true);
					}
				}
			}
		});

		it(`leaves every seat at the table within reach with ${season.id}'s pieces out`, () => {
			const grid = createPlazaGrid();
			grid.setExtra(ground);
			expect(grid.isFree(PLAYER_START.x, PLAYER_START.z)).toBe(true);
			for (const table of TABLES) {
				for (const seat of table.seats) {
					const path = grid.findPath(PLAYER_START, seat);
					expect(path.length, `${seat.x}, ${seat.z}`).toBeGreaterThan(0);
				}
			}
		});
	}
});
