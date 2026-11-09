import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { BODY_RADIUS } from './avatars/body';
import { createCrowd } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { POUF } from './layout';
import { createNavGrid } from './nav/grid';
import { cameraPosition } from './shot';
import { BOUNDS, CLEARANCE, createPlazaGrid, groundHeight, OBSTACLES } from './nav/walkable';
import { createRandom } from './random';
import { distanceTo, REACH } from './reach';
import { SEATS, TABLES, tableOf } from './tables';

const DT = 1 / 30;

/** How far the way a seat faces turns from the strip's camera, in degrees. */
function turnFromCamera(
	seat: { x: number; z: number; facing: number },
	camera: { x: number; z: number },
) {
	const ahead = { x: Math.sin(seat.facing), z: Math.cos(seat.facing) };
	const toCamera = { x: camera.x - seat.x, z: camera.z - seat.z };
	const cos = (ahead.x * toCamera.x + ahead.z * toCamera.z) / Math.hypot(toCamera.x, toCamera.z);
	return (Math.acos(Math.min(1, cos)) * 180) / Math.PI;
}

describe('TABLES', () => {
	it('has one table, where every game is played', () => {
		expect(TABLES.map((t) => t.id)).toEqual(['games']);
		for (const table of TABLES) expect(tableOf(table.id)).toBe(table);
	});

	it("keeps walking off every table's footprint", () => {
		const grid = createPlazaGrid();
		for (const { at } of TABLES) expect(grid.isFree(at.x, at.z)).toBe(false);
	});

	describe.each(TABLES)('$id', (table) => {
		it('seats as many as a game seats, apart, each facing the table', () => {
			expect(table.seats).toHaveLength(SEATS);
			expect(SEATS).toBe(12);
			table.seats.forEach((seat, i) => {
				const ahead = { x: Math.sin(seat.facing), z: Math.cos(seat.facing) };
				const toTable = { x: table.at.x - seat.x, z: table.at.z - seat.z };
				expect(ahead.x * toTable.x + ahead.z * toTable.z, `seat ${i}`).toBeGreaterThan(0);
				for (const other of table.seats.slice(i + 1)) {
					const apart = Math.hypot(other.x - seat.x, other.z - seat.z);
					expect(apart, `seat ${i}`).toBeGreaterThan(2 * BODY_RADIUS);
				}
			});
		});

		it('seats them in one row, on their poufs, none behind another as the strip sees them', () => {
			const camera = cameraPosition(table.strip);
			const az = (table.strip.az * Math.PI) / 180;
			const across = ({ x, z }: { x: number; z: number }): number =>
				((x - camera.x) * Math.sin(az) - (z - camera.z) * Math.cos(az)) /
				Math.hypot(x - camera.x, z - camera.z);
			for (const [i, seat] of table.seats.entries()) {
				expect(seat.height, `seat ${i}`).toBe(POUF.sit);
				// Each one three quarters of an avatar's width or more across from every other, seen from
				// the camera: side by side, at most brushing, never one behind another.
				for (const other of table.seats.slice(i + 1)) {
					const apart =
						Math.abs(across(seat) - across(other)) *
						Math.hypot(seat.x - camera.x, seat.z - camera.z);
					expect(apart, `seat ${i}`).toBeGreaterThan(1.5 * BODY_RADIUS);
				}
			}
		});

		it("seats them clear of everything but the table's own footprint", () => {
			const others = OBSTACLES.filter((o) => o !== table.footprint);
			const grid = createNavGrid(BOUNDS, others, CLEARANCE, 0.05);
			for (const [i, seat] of table.seats.entries())
				expect(grid.isFree(seat.x, seat.z), `seat ${i}`).toBe(true);
		});

		it('seats each on walkable ground, so that a walk there ends on the seat itself', () => {
			const grid = createPlazaGrid();
			const corner = grid.nearestFree(BOUNDS.x0 + 0.5, BOUNDS.z0 + 0.5);
			for (const [i, seat] of table.seats.entries()) {
				expect(grid.isFree(seat.x, seat.z), `seat ${i}`).toBe(true);
				expect(grid.findPath(corner, seat).at(-1), `seat ${i}`).toEqual(seat);
			}
		});

		it('walks to each seat from across the plaza, its last step in crossing nothing', () => {
			const grid = createPlazaGrid();
			const corners = [
				grid.nearestFree(BOUNDS.x1 - 0.5, BOUNDS.z1 - 0.5),
				grid.nearestFree(BOUNDS.x0 + 0.5, BOUNDS.z1 - 0.5),
				grid.nearestFree(BOUNDS.x0 + 0.5, BOUNDS.z0 + 0.5),
				grid.nearestFree(BOUNDS.x1 - 2, BOUNDS.z0 + 2.5),
			];
			const others = OBSTACLES.filter((o) => o !== table.footprint);
			for (const [i, seat] of table.seats.entries()) {
				// As the crowd walks to a seat: to the free ground nearest it, then straight in.
				const last = grid.nearestFree(seat.x, seat.z);
				for (const from of corners)
					expect(grid.findPath(from, last).length, `seat ${i}`).toBeGreaterThan(0);
				for (let k = 0; k <= 100; k++) {
					const x = last.x + ((seat.x - last.x) * k) / 100;
					const z = last.z + ((seat.z - last.z) * k) / 100;
					// Into no prop, and short of the table's top by an avatar's front.
					for (const o of others) expect(distanceTo(o, x, z), `seat ${i}`).toBeGreaterThan(0);
					expect(distanceTo(table.footprint, x, z), `seat ${i}`).toBeGreaterThan(0.1);
				}
			}
		});

		it('seats them within reach of the table, so a player who stands up is next to it', () => {
			for (const seat of table.seats)
				expect(distanceTo(table.footprint, seat.x, seat.z)).toBeLessThan(REACH);
		});

		it("lists the seat nearest the middle of the strip's view first, then outward", () => {
			// How far off the camera's line of sight each seat is, seen from above.
			const camera = cameraPosition(table.strip);
			const look = { x: table.strip.target.x - camera.x, z: table.strip.target.z - camera.z };
			const length = Math.hypot(look.x, look.z);
			const off = table.seats.map((seat) =>
				Math.abs(((seat.x - camera.x) * look.z - (seat.z - camera.z) * look.x) / length),
			);
			for (let i = 1; i < off.length; i++)
				expect(off[i], `seat ${i}`).toBeGreaterThanOrEqual((off[i - 1] ?? 0) - 1e-9);
			// A party of four sits in the middle: two each side of it.
			const [a = 0, b = 0, c = 0, d = 0] = table.seats.map(({ x }) => x - table.strip.target.x);
			expect([a, c].every((x) => x < 0) && [b, d].every((x) => x > 0)).toBe(true);
		});

		it("seats them facing the strip's camera, the outer ones turned from it no more than a third", () => {
			const camera = cameraPosition(table.strip);
			for (const [i, seat] of table.seats.entries())
				expect(turnFromCamera(seat, camera), `seat ${i}`).toBeLessThan(30);
		});

		it('takes its top in whole, and nothing on it stands past its edge', () => {
			const { footprint } = table;
			for (const { x, z, hx, hz, turn = 0 } of table.blockers)
				for (const [sx, sz] of [
					[-1, -1],
					[-1, 1],
					[1, -1],
					[1, 1],
				] as const) {
					const lx = sx * hx;
					const lz = sz * hz;
					const cx = x + lx * Math.cos(turn) + lz * Math.sin(turn);
					const cz = z - lx * Math.sin(turn) + lz * Math.cos(turn);
					// Each blocker's corners within a few centimetres of the top, its arms included.
					expect(distanceTo(footprint, cx, cz)).toBeLessThan(0.02);
				}
		});

		it('lets the player walk to each seat, sit, and walk away again', () => {
			for (const [i, seat] of table.seats.entries()) {
				const crowd = createCrowd({
					members: [
						{ design: PLAYER, ...PLAYER_START, wanders: false, gait: { speed: 2.6, cadence: 13 } },
					],
					grid: createPlazaGrid(),
					ground: groundHeight,
					random: createRandom(1),
					wander: false,
				});
				const player = crowd.avatars[0];
				let time = 0;
				const run = (seconds: number): void => {
					for (let t = 0; t < seconds; t += DT) crowd.step(DT, (time += DT));
				};
				crowd.sit(0, seat);
				run(15);
				expect(player?.sit.value, `seat ${i}`).toBeCloseTo(1, 2);
				expect(player?.height.value, `seat ${i}`).toBeCloseTo(seat.height, 2);
				expect(Math.hypot((player?.x ?? 0) - seat.x, (player?.z ?? 0) - seat.z)).toBeLessThan(0.05);
				crowd.stand(0);
				let back = false;
				crowd.walkTo(0, PLAYER_START.x, PLAYER_START.z, () => (back = true));
				run(15);
				expect(back, `seat ${i}`).toBe(true);
			}
		});
	});
});
