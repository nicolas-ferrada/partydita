import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { BODY_RADIUS } from './avatars/body';
import { createCrowd } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { onPlank } from './benches';
import { cameraPosition } from './shot';
import { createNavGrid } from './nav/grid';
import { BOUNDS, CLEARANCE, createPlazaGrid, groundHeight, OBSTACLES } from './nav/walkable';
import { createRandom } from './random';
import { distanceTo, REACH } from './reach';
import { TABLES, tableOf } from './tables';

const DT = 1 / 30;

describe('TABLES', () => {
	it('has the four tables, each once', () => {
		expect(TABLES.map((t) => t.id).sort()).toEqual(['impostor', 'trivia', 'tutti', 'twentyOne']);
		for (const table of TABLES) expect(tableOf(table.id)).toBe(table);
	});

	it("keeps walking off every table's footprint", () => {
		const grid = createPlazaGrid();
		for (const { footprint } of TABLES) expect(grid.isFree(footprint.x, footprint.z)).toBe(false);
	});

	describe.each(TABLES)('$id', (table) => {
		it('seats its players apart, each facing the table', () => {
			expect(table.seats.length).toBeGreaterThanOrEqual(3);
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

		it('seats its back row after those nearest it, higher, and behind those before it', () => {
			const front = table.seats.slice(0, table.seats.length - table.backRow.length);
			expect(table.seats.slice(front.length)).toEqual(table.backRow);
			expect(front.length).toBeGreaterThan(0);
			expect(table.backRow.length).toBeGreaterThan(0);
			const camera = cameraPosition(table.strip);
			const az = (table.strip.az * Math.PI) / 180;
			const across = ({ x, z }: { x: number; z: number }): number =>
				(x - camera.x) * Math.sin(az) - (z - camera.z) * Math.cos(az);
			const away = ({ x, z }: { x: number; z: number }): number =>
				Math.hypot(x - camera.x, z - camera.z);
			for (const [i, seat] of table.backRow.entries()) {
				for (const before of front) {
					expect(seat.height, `back seat ${i}`).toBeGreaterThan(before.height);
					// Those before them on the strip, an avatar's width or less across from them, are
					// nearer the camera.
					if (Math.abs(across(seat) - across(before)) < 2 * BODY_RADIUS)
						expect(away(seat), `back seat ${i}`).toBeGreaterThan(away(before));
				}
			}
		});

		it("seats them clear of everything but the table's own footprint and benches", () => {
			const own = new Set([table.footprint, ...table.benches]);
			const others = OBSTACLES.filter((o) => !own.has(o));
			const grid = createNavGrid(BOUNDS, others, CLEARANCE, 0.05);
			for (const [i, seat] of table.seats.entries())
				expect(grid.isFree(seat.x, seat.z), `seat ${i}`).toBe(true);
		});

		it("leaves no walkable ground on its back row's benches", () => {
			const grid = createPlazaGrid();
			for (const [i, plank] of table.planks.entries())
				for (let x = plank.x - 0.6; x <= plank.x + 0.6; x += 0.02)
					for (let z = plank.z - 0.6; z <= plank.z + 0.6; z += 0.02)
						if (onPlank(plank, x, z)) expect(grid.isFree(x, z), `plank ${i}`).toBe(false);
		});

		it('walks to each seat from across the plaza, and into it past no other bench', () => {
			const grid = createPlazaGrid();
			const far = grid.nearestFree(BOUNDS.x1 - 0.5, BOUNDS.z1 - 0.5);
			const planks = TABLES.flatMap((t) => t.planks);
			for (const [i, seat] of table.seats.entries()) {
				// As the crowd walks to a seat: to the free ground nearest it, then straight in.
				const last = grid.nearestFree(seat.x, seat.z);
				expect(grid.findPath(far, last).length, `seat ${i}`).toBeGreaterThan(0);
				const others = planks.filter((plank) => plank.x !== seat.x || plank.z !== seat.z);
				for (let k = 0; k <= 100; k++) {
					const x = last.x + ((seat.x - last.x) * k) / 100;
					const z = last.z + ((seat.z - last.z) * k) / 100;
					expect(
						others.some((plank) => onPlank(plank, x, z)),
						`seat ${i}`,
					).toBe(false);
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
			const look = { x: table.at.x - camera.x, z: table.at.z - camera.z };
			const length = Math.hypot(look.x, look.z);
			const off = table.seats.map((seat) =>
				Math.abs(((seat.x - camera.x) * look.z - (seat.z - camera.z) * look.x) / length),
			);
			// With an even number of seats, two share the middle.
			const [first] = off;
			const secondNearest = [...off].sort((a, b) => a - b)[1];
			if (first === undefined || secondNearest === undefined) throw new Error('too few seats');
			expect(first).toBeLessThanOrEqual(secondNearest);
			expect(off.at(-1)).toBeGreaterThan(first);
		});

		it("seats them facing the strip's camera, never with their backs to it", () => {
			const camera = cameraPosition(table.strip);
			for (const [i, seat] of table.seats.entries()) {
				const ahead = { x: Math.sin(seat.facing), z: Math.cos(seat.facing) };
				const toCamera = { x: camera.x - seat.x, z: camera.z - seat.z };
				expect(ahead.x * toCamera.x + ahead.z * toCamera.z, `seat ${i}`).toBeGreaterThan(0);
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
