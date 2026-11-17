import { InstancedMesh, Line3, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { BODY_RADIUS } from './avatars/body';
import { createCrowd, type Seat } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { createAvatarMeshes } from './avatars/meshes';
import { PARTS } from './avatars/parts';
import { poseAt, restPose, SWAY } from './avatars/pose';
import { FACE, OVER } from './camera/closeUp';
import { seatsFromLeft } from './camera/strip';
import { createMaterials } from './kit/materials';
import { POUF } from './layout';
import { createOutline } from './outline';
import { createNavGrid } from './nav/grid';
import { cameraPosition, type Point } from './shot';
import { BOUNDS, CLEARANCE, createPlazaGrid, groundHeight, OBSTACLES } from './nav/walkable';
import { createRandom } from './random';
import { distanceTo, REACH } from './reach';
import { SEATS, TABLES, tableOf, type Blocker } from './tables';

const DT = 1 / 30;

/** An arm as the meshes draw it: the two ends of its axis, and how thick it is around them. */
interface Capsule {
	readonly from: Vector3;
	readonly to: Vector3;
	readonly radius: number;
}

/**
 * The arms of those seated in `seats`, listed from the left, as they rest once sat, as the crowd
 * poses them and the meshes draw them, breathing in and out, and each swaying either way, as far as
 * the idle sway takes them: every way two neighbours may lean, toward each other included. For each
 * of those, each seat's two arms.
 */
function seatedArms(seats: readonly Seat[]): Capsule[][][] {
	const crowd = createCrowd({
		members: seats.map(({ x, z }) => ({
			design: PLAYER,
			x,
			z,
			facing: 0,
			wanders: false,
			gait: { speed: 2.6, cadence: 13 },
		})),
		grid: createPlazaGrid(),
		ground: groundHeight,
		random: createRandom(1),
		wander: false,
	});
	seats.forEach((seat, i) => crowd.place(i, seat.x, seat.z, seat));
	let time = 0;
	for (let t = 0; t < 5; t += DT) crowd.step(DT, (time += DT));
	const meshes = createAvatarMeshes(
		{ materials: createMaterials(), outline: createOutline() },
		'near',
	);
	meshes.assign(seats.map(() => ({ design: PLAYER, dimmed: false })));
	// Each part's mesh is the first in a group of its own, the groups in the order of the parts.
	const arm = meshes.group.children[PARTS.findIndex((p) => p.key === 'arm')]?.children[0];
	if (!(arm instanceof InstancedMesh)) throw new Error('no arm');
	arm.geometry.computeBoundingBox();
	const box = arm.geometry.boundingBox;
	if (!box) throw new Error('no arm');
	// The arm hangs down its own y, as round as it's wide.
	const radius = (box.max.x - box.min.x) / 2;
	const ends = [new Vector3(0, box.max.y - radius, 0), new Vector3(0, box.min.y + radius, 0)];
	const poses = crowd.avatars.map((avatar) => {
		const pose = restPose();
		poseAt(avatar, time, 1, pose);
		return pose;
	});
	const frame = new Matrix4();
	const scale = new Vector3();
	const lean = [
		() => SWAY,
		() => -SWAY,
		(i: number) => (i % 2 ? SWAY : -SWAY),
		(i: number) => (i % 2 ? -SWAY : SWAY),
	];
	return lean.flatMap((sway) =>
		[-1, 1].map((breath) => {
			poses.forEach((pose, i) => {
				pose.sway = sway(i);
				pose.breath = breath;
			});
			meshes.update(poses);
			return seats.map((_, i) =>
				[0, 1].map((side) => {
					arm.getMatrixAt(i * 2 + side, frame);
					const [from = new Vector3(), to = new Vector3()] = ends.map((end) =>
						end.clone().applyMatrix4(frame),
					);
					return { from, to, radius: radius * scale.setFromMatrixScale(frame).x };
				}),
			);
		}),
	);
}

/** How far apart two arms are, surface to surface, in metres: less than nothing where they overlap. */
function gapBetween(a: Capsule, b: Capsule): number {
	const line = new Line3(b.from, b.to);
	const on = new Vector3();
	let nearest = Number.POSITIVE_INFINITY;
	for (let k = 0; k <= 100; k++) {
		const point = a.from.clone().lerp(a.to, k / 100);
		nearest = Math.min(nearest, point.distanceTo(line.closestPointToPoint(point, true, on)));
	}
	return nearest - a.radius - b.radius;
}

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

/**
 * Whether the line from `from` to `to` passes through `box`, from the ground up to its height and
 * `over` more, turned as it stands.
 */
function passesThrough(box: Blocker, over: number, from: Point, to: Point): boolean {
	const turn = box.turn ?? 0;
	// In the box's own frame, where it isn't turned.
	const local = ({ x, z }: Point): { x: number; z: number } => ({
		x: (x - box.x) * Math.cos(turn) - (z - box.z) * Math.sin(turn),
		z: (x - box.x) * Math.sin(turn) + (z - box.z) * Math.cos(turn),
	});
	const a = local(from);
	const b = local(to);
	// The stretch of the line, from 0 at `from` to 1 at `to`, over the box's ground.
	let low = 0;
	let high = 1;
	for (const [start, change, half] of [
		[a.x, b.x - a.x, box.hx],
		[a.z, b.z - a.z, box.hz],
	] as const) {
		if (change === 0) {
			if (Math.abs(start) > half) return false;
			continue;
		}
		const enter = (-half - start) / change;
		const leave = (half - start) / change;
		low = Math.max(low, Math.min(enter, leave));
		high = Math.min(high, Math.max(enter, leave));
	}
	if (low >= high) return false;
	// The line is straight, so its lowest over the box is at one end of that stretch.
	const lowest = Math.min(from.y + (to.y - from.y) * low, from.y + (to.y - from.y) * high);
	return lowest < box.high + over;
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

		it.each([3, 6, 12])(
			'seats them far enough apart that, with %i seated, no two neighbours’ arms touch',
			(count) => {
				// A game seats them from the middle out: the first seats, side by side from the left.
				const seats = seatsFromLeft(table)
					.filter((place) => place < count)
					.map((place) => {
						const seat = table.seats[place];
						if (!seat) throw new Error(`no seat ${place}`);
						return seat;
					});
				let closest = Number.POSITIVE_INFINITY;
				for (const arms of seatedArms(seats))
					for (let i = 1; i < seats.length; i++)
						for (const a of arms[i - 1] ?? [])
							for (const b of arms[i] ?? []) closest = Math.min(closest, gapBetween(a, b));
				// A centimetre apart at least, however they sway.
				expect(closest).toBeGreaterThan(0.01);
			},
		);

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

		it("shows each one seated whole from the foot of their mouth up, over its top and what stands on it, from the strip's camera, the lowest that looks at the whole row", () => {
			const camera = cameraPosition(table.strip);
			const covered: string[] = [];
			for (const [i, seat] of table.seats.entries()) {
				const ahead = { x: Math.sin(seat.facing), z: Math.cos(seat.facing) };
				for (const [side, up, forward] of FACE) {
					const point = {
						x: seat.x + ahead.x * forward + ahead.z * side,
						y: seat.height + up,
						z: seat.z + ahead.z * forward - ahead.x * side,
					};
					if (table.blockers.some((box) => passesThrough(box, OVER, camera, point)))
						covered.push(`seat ${i}, ${up} m up`);
				}
			}
			expect(covered).toEqual([]);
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
