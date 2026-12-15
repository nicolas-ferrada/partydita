import { describe, expect, it } from 'vitest';
import { centimetres } from '@partydita/protocol';
import { facing, wrapAngle } from '../blend';
import { createNavGrid, type Obstacle } from '../nav/grid';
import { createPlazaGrid, SEAT_FOOTPRINTS } from '../nav/walkable';
import { createRandom } from '../random';
import { distanceTo } from '../reach';
import { TABLES } from '../tables';
import { aimAt } from './aim';
import { createCrowd, LIFT, NO_CUE, PERSONAL_SPACE, type Crowd, type Member } from './crowd';
import { ARM, PLAYER, type Design } from './design';
import { poseAt, restPose, type Pose } from './pose';

const DT = 1 / 60;
const BOX = { x0: 0, x1: 10, z0: 0, z1: 10 };
const PILLAR: Obstacle = { kind: 'rect', x: 5, z: 5, hx: 1, hz: 1 };
const grid = createNavGrid(BOX, [PILLAR], 0.4, 0.35);
const flat = (): number => 0;
const WALKER = { speed: 1.15, cadence: 9 };

const member = (x: number, z: number, design: Design = PLAYER, wanders = false): Member => ({
	design,
	x,
	z,
	facing: 0,
	wanders,
	gait: WALKER,
});

function crowdOf(members: readonly Member[], seed = 1): Crowd {
	return createCrowd({ members, grid, ground: flat, random: createRandom(seed) });
}

/** Steps the crowd frame by frame, keeping avatar 0's pose after each frame. */
function film(crowd: Crowd, frames: number, clock: { time: number }, poses: Pose[] = []): Pose[] {
	for (let i = 0; i < frames; i++) {
		clock.time += DT;
		crowd.step(DT, clock.time);
		const avatar = crowd.avatars[0];
		if (!avatar) throw new Error('no avatar');
		const pose = restPose();
		poseAt(avatar, clock.time, 1, pose);
		poses.push(pose);
	}
	return poses;
}

/** The largest frame-to-frame change of a pose's channel. */
function largestStep(poses: readonly Pose[], read: (p: Pose) => number, angle = false): number {
	let largest = 0;
	for (let i = 1; i < poses.length; i++) {
		const a = poses[i - 1];
		const b = poses[i];
		if (!a || !b) continue;
		const d = read(b) - read(a);
		largest = Math.max(largest, Math.abs(angle ? wrapAngle(d) : d));
	}
	return largest;
}

/** The furthest an avatar moves on the ground in one frame. */
function largestMove(poses: readonly Pose[]): number {
	let largest = 0;
	for (let i = 1; i < poses.length; i++) {
		const a = poses[i - 1];
		const b = poses[i];
		if (a && b) largest = Math.max(largest, Math.hypot(b.x - a.x, b.z - a.z));
	}
	return largest;
}

describe('a goal set mid-blend', () => {
	it('turns on from where the avatar faces, never snapping to the new facing', () => {
		const crowd = crowdOf([member(2, 2)]);
		const clock = { time: 0 };
		crowd.face(0, Math.PI);
		const poses = film(crowd, 8, clock);
		crowd.face(0, -Math.PI / 2);
		film(crowd, 90, clock, poses);
		// A half turn from rest moves at most RATE / e of the way per second: about 0.23 rad a frame.
		expect(largestStep(poses, (p) => p.facing, true)).toBeLessThan(0.25);
		expect(wrapAngle((poses.at(-1)?.facing ?? 0) + Math.PI / 2)).toBeCloseTo(0, 2);
	});

	it('lowers a raised arm to walk and raises it again when stopped mid-way, with no jump', () => {
		const waving: Design = { ...PLAYER, arms: [ARM.up, ARM.down] };
		const crowd = crowdOf([member(1, 8, waving)]);
		const clock = { time: 0 };
		crowd.walkTo(0, 8, 8);
		const poses = film(crowd, 12, clock);
		crowd.stop(0);
		film(crowd, 90, clock, poses);
		const lowest = Math.min(...poses.map((p) => p.arms[0]));
		expect(lowest).toBeLessThan(ARM.up - 0.5);
		expect(poses.at(-1)?.arms[0]).toBeCloseTo(ARM.up, 2);
		expect(largestStep(poses, (p) => p.arms[0])).toBeLessThan(0.25);
		expect(largestStep(poses, (p) => p.arms[1])).toBeLessThan(0.25);
		expect(largestStep(poses, (p) => p.feet[0])).toBeLessThan(0.03);
		expect(largestStep(poses, (p) => p.hop)).toBeLessThan(0.02);
		expect(largestStep(poses, (p) => p.lean)).toBeLessThan(0.02);
		expect(largestStep(poses, (p) => p.breath)).toBeLessThan(0.1);
	});

	it('sits down, stands up half way down, and walks off, with no jump', () => {
		const crowd = crowdOf([member(2, 8)]);
		const clock = { time: 0 };
		const seat = { x: 3, z: 8, facing: Math.PI, height: 0.45 };
		crowd.sit(0, seat);
		const poses = film(crowd, 200, clock);
		const avatar = crowd.avatars[0];
		expect(avatar?.sit.value).toBeCloseTo(1, 2);
		expect(poses.at(-1)?.y).toBeCloseTo(0.45, 2);
		expect(wrapAngle((poses.at(-1)?.facing ?? 0) - Math.PI)).toBeCloseTo(0, 2);
		crowd.stand(0);
		film(crowd, 6, clock, poses);
		expect(avatar?.sit.value).toBeGreaterThan(0.3);
		expect(avatar?.sit.value).toBeLessThan(0.95);
		// Back down, half way up.
		crowd.sit(0, seat);
		film(crowd, 6, clock, poses);
		crowd.walkTo(0, 8, 8);
		film(crowd, 240, clock, poses);
		expect(avatar?.sit.value).toBeCloseTo(0, 2);
		expect(largestStep(poses, (p) => p.y)).toBeLessThan(0.05);
		expect(largestStep(poses, (p) => p.feet[0])).toBeLessThan(0.03);
		expect(largestStep(poses, (p) => p.feet[1])).toBeLessThan(0.03);
		expect(largestStep(poses, (p) => p.facing, true)).toBeLessThan(0.25);
		expect(largestMove(poses)).toBeLessThanOrEqual(WALKER.speed * DT + 1e-9);
	});

	it('steps out of a seat within an obstacle the way it stepped in', () => {
		// On a bench against the pillar's side, deeper into the clearance than one cell.
		const seat = { x: 5, z: 3.95, facing: Math.PI, height: 0.3 };
		expect(grid.isFree(seat.x, seat.z)).toBe(false);
		expect(grid.isFree(seat.x, seat.z - 0.35)).toBe(false);
		const crowd = crowdOf([member(2, 2)]);
		const clock = { time: 0 };
		crowd.sit(0, seat);
		film(crowd, 300, clock);
		const avatar = crowd.avatars[0];
		expect(avatar?.x).toBeCloseTo(seat.x, 1);
		expect(avatar?.z).toBeCloseTo(seat.z, 1);
		expect(avatar?.sit.value).toBeCloseTo(1, 2);
		crowd.stand(0);
		let arrived = false;
		crowd.walkTo(0, 2, 2, () => (arrived = true));
		const poses = film(crowd, 300, clock);
		expect(arrived).toBe(true);
		expect(poses.at(-1)?.x).toBeCloseTo(2, 1);
		expect(largestMove(poses)).toBeLessThanOrEqual(WALKER.speed * DT + 1e-9);
	});
});

describe('walking', () => {
	it('walks around an obstacle to its goal, arrives once, and never stands in a blocked cell', () => {
		const crowd = crowdOf([member(2, 5)]);
		const clock = { time: 0 };
		let arrivals = 0;
		crowd.walkTo(0, 8, 5, () => arrivals++);
		const poses = film(crowd, 60 * 12, clock);
		for (const p of poses) expect(grid.isFree(p.x, p.z), `${p.x}, ${p.z}`).toBe(true);
		const end = poses.at(-1);
		expect(end?.x).toBeCloseTo(8, 1);
		expect(end?.z).toBeCloseTo(5, 1);
		expect(arrivals).toBe(1);
		// It starts and stops gently: its first and last steps are short.
		const step = (i: number): number => {
			const a = poses.at(i - 1);
			const b = poses.at(i);
			return a && b ? Math.hypot(b.x - a.x, b.z - a.z) : 0;
		};
		expect(step(1)).toBeLessThan(WALKER.speed * DT * 0.3);
		expect(largestMove(poses)).toBeLessThanOrEqual(WALKER.speed * DT + 1e-9);
	});

	it('turns each corner of a path on the corner itself, so it never cuts into a blocked cell', () => {
		// A route across the plaza that bends tightly around its props, at the player's pace, on a
		// 60 Hz and a 144 Hz screen.
		const plaza = createPlazaGrid();
		for (const [speed, dt] of [
			[2.6, 1 / 60],
			[1.15, 1 / 144],
			[1.9, 1 / 144],
		] as const) {
			const crowd = createCrowd({
				members: [{ ...member(8, 0), gait: { speed, cadence: 13 } }],
				grid: plaza,
				ground: flat,
				random: createRandom(1),
			});
			crowd.walkTo(0, -9.685, -0.603);
			let time = 0;
			for (let frame = 0; frame < 20 / dt; frame++) {
				time += dt;
				crowd.step(dt, time);
				const a = crowd.avatars[0];
				expect(a && plaza.isFree(a.x, a.z), `${speed} m/s, frame ${frame}`).toBe(true);
			}
			expect(crowd.avatars[0]?.x).toBeCloseTo(-9.685, 1);
		}
	});

	it('goes nowhere, and never calls back, when its goal is out of reach', () => {
		const walled = createNavGrid(
			BOX,
			[
				{ kind: 'rect', x: 8, z: 6.5, hx: 2.1, hz: 0.4 },
				{ kind: 'rect', x: 6.5, z: 8.5, hx: 0.4, hz: 2.1 },
			],
			0,
			0.5,
		);
		const crowd = createCrowd({
			members: [member(2, 2)],
			grid: walled,
			ground: flat,
			random: createRandom(1),
		});
		let arrived = false;
		crowd.walkTo(0, 8.5, 8.5, () => (arrived = true));
		const clock = { time: 0 };
		const poses = film(crowd, 120, clock);
		expect(arrived).toBe(false);
		expect(poses.at(-1)?.x).toBe(2);
		expect(poses.at(-1)?.z).toBe(2);
	});

	it('eases apart two avatars standing on one another, keeping off the obstacle', () => {
		const crowd = crowdOf([member(3, 3), member(3.1, 3)]);
		const clock = { time: 0 };
		film(crowd, 120, clock);
		const [a, b] = crowd.avatars;
		expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0))).toBeGreaterThan(0.6);
		for (const avatar of crowd.avatars) expect(grid.isFree(avatar.x, avatar.z)).toBe(true);
	});
});

describe('steering', () => {
	/** The largest change in a pose's look from one frame to the next stays small. */
	function expectNoSnap(poses: readonly Pose[]): void {
		expect(largestStep(poses, (p) => p.facing, true)).toBeLessThan(0.25);
		expect(largestStep(poses, (p) => p.feet[0])).toBeLessThan(0.03);
		expect(largestStep(poses, (p) => p.feet[1])).toBeLessThan(0.03);
		expect(largestStep(poses, (p) => p.hop)).toBeLessThan(0.02);
		expect(largestStep(poses, (p) => p.lean)).toBeLessThan(0.02);
		expect(largestStep(poses, (p) => p.arms[0])).toBeLessThan(0.25);
		expect(largestMove(poses)).toBeLessThanOrEqual(WALKER.speed * DT + 1e-9);
	}

	it('speeds up, turns back and slows to a stop, all without a jump', () => {
		const crowd = crowdOf([member(2, 2)]);
		const clock = { time: 0 };
		crowd.steer(0, 1, 0);
		const poses = film(crowd, 60, clock);
		const turned = poses.at(-1)?.x ?? 0;
		crowd.steer(0, -1, 0);
		film(crowd, 90, clock, poses);
		crowd.steer(0, 0, 0);
		film(crowd, 90, clock, poses);
		expectNoSnap(poses);
		// It sets off and stops gently.
		const step = (i: number): number => Math.abs((poses.at(i)?.x ?? 0) - (poses.at(i - 1)?.x ?? 0));
		expect(step(1)).toBeLessThan(WALKER.speed * DT * 0.3);
		expect(step(-1)).toBeLessThan(1e-3);
		// It went right at its pace, came back past where it started, and faces the way it last went.
		expect(turned).toBeGreaterThan(2 + WALKER.speed * 0.6);
		expect(poses.at(-1)?.x).toBeLessThan(2);
		expect(wrapAngle((poses.at(-1)?.facing ?? 0) + Math.PI / 2)).toBeCloseTo(0, 2);
		expect(crowd.avatars[0]?.steer).toBeNull();
	});

	it('walks at the share of its pace a half-tilted stick asks for', () => {
		const crowd = crowdOf([member(2, 2)]);
		crowd.steer(0, 0, 0.5);
		film(crowd, 120, { time: 0 });
		expect(crowd.avatars[0]?.drift[1].value).toBeCloseTo(WALKER.speed / 2, 2);
		expect(crowd.avatars[0]?.drift[0].value).toBeCloseTo(0, 6);
	});

	it('drops the path it was walking, bending its course without a jump, and never arrives', () => {
		const crowd = crowdOf([member(2, 2)]);
		const clock = { time: 0 };
		let arrived = false;
		crowd.walkTo(0, 8, 2, () => (arrived = true));
		const poses = film(crowd, 40, clock);
		crowd.steer(0, 0, 1);
		film(crowd, 120, clock, poses);
		expectNoSnap(poses);
		expect(arrived).toBe(false);
		expect(crowd.avatars[0]?.path).toHaveLength(0);
		expect(poses.at(-1)?.z).toBeGreaterThan(3);
	});

	it('walks a tapped path once let go, from where it slowed to', () => {
		const crowd = crowdOf([member(2, 2)]);
		const clock = { time: 0 };
		crowd.steer(0, 0, 1);
		const poses = film(crowd, 60, clock);
		crowd.steer(0, 0, 0);
		let arrived = 0;
		crowd.walkTo(0, 2, 8.5, () => arrived++);
		film(crowd, 60 * 8, clock, poses);
		expectNoSnap(poses);
		expect(arrived).toBe(1);
		expect(poses.at(-1)?.z).toBeCloseTo(8.5, 1);
	});

	it('stops at an obstacle pushed head-on, and never passes through it', () => {
		const crowd = crowdOf([member(2, 5)]);
		crowd.steer(0, 1, 0);
		const poses = film(crowd, 300, { time: 0 });
		for (const p of poses) expect(grid.isFree(p.x, p.z), `${p.x}, ${p.z}`).toBe(true);
		expectNoSnap(poses);
		expect(poses.at(-1)?.x).toBeLessThan(PILLAR.x - PILLAR.hx);
		expect(poses.at(-1)?.z).toBeCloseTo(5, 1);
		// Against it, its stride settles rather than walking on the spot.
		expect(crowd.avatars[0]?.speed.value).toBeLessThan(0.05);
	});

	it('slides along an obstacle walked into at an angle, and on past it', () => {
		const crowd = crowdOf([member(2, 4.6)]);
		const clock = { time: 0 };
		crowd.steer(0, Math.cos(0.4), Math.sin(0.4));
		const poses = film(crowd, 60 * 8, clock);
		for (const p of poses) expect(grid.isFree(p.x, p.z), `${p.x}, ${p.z}`).toBe(true);
		expectNoSnap(poses);
		const end = poses.at(-1);
		expect(end?.x).toBeGreaterThan(PILLAR.x + PILLAR.hx);
		expect(end?.z).toBeGreaterThan(PILLAR.z + PILLAR.hz);
	});

	it('stands up from a seat by its table and walks out', () => {
		const crowd = crowdOf([member(2, 5)]);
		const clock = { time: 0 };
		// Closer to the pillar than walking keeps, as a seat by a table is.
		const seat = { x: 3.7, z: 5, facing: Math.PI / 2, height: 0.45 };
		expect(grid.isFree(seat.x, seat.z)).toBe(false);
		crowd.sit(0, seat);
		const poses = film(crowd, 240, clock);
		expect(crowd.avatars[0]?.sit.value).toBeCloseTo(1, 2);
		crowd.steer(0, -1, 0);
		film(crowd, 120, clock, poses);
		expectNoSnap(poses);
		const avatar = crowd.avatars[0];
		expect(avatar?.sit.value).toBeLessThan(0.01);
		expect(avatar && grid.isFree(avatar.x, avatar.z)).toBe(true);
		expect(avatar?.x).toBeLessThan(3);
	});
});

describe('coming and going', () => {
	it('adds an avatar with an id of its own, and takes one out, the others keeping theirs', () => {
		const crowd = crowdOf([member(2, 2), member(3, 3)]);
		const added = crowd.add(member(8, 8));
		expect(added.id).toBe(2);
		crowd.walkTo(1, 2, 8);
		crowd.remove(1);
		expect(crowd.avatars.map((a) => a.id)).toEqual([0, 2]);
		expect(crowd.find(1)).toBeUndefined();
		expect(crowd.find(2)).toBe(added);
		// Its search still queued goes with it, and the rest go on.
		crowd.walkTo(2, 8, 2);
		film(crowd, 60 * 6, { time: 0 });
		expect(added.x).toBeCloseTo(8, 1);
		expect(added.z).toBeCloseTo(2, 1);
	});

	it('places an avatar at once, standing or seated, and drops whatever it was doing', () => {
		const crowd = crowdOf([member(2, 2)]);
		const clock = { time: 0 };
		crowd.walkTo(0, 8, 2);
		film(crowd, 30, clock);
		crowd.place(0, 2, 8);
		const avatar = crowd.avatars[0];
		expect(avatar).toMatchObject({ x: 2, z: 8, path: [], pending: null, seat: null });
		expect(avatar?.speed.value).toBe(0);
		const seat = { x: 3, z: 8, facing: Math.PI, height: 0.45 };
		crowd.place(0, 0, 0, seat);
		expect(avatar).toMatchObject({ x: 3, z: 8, seat });
		expect(avatar?.sit.value).toBe(1);
		expect(avatar?.height.value).toBe(0.45);
		expect(avatar?.facing.value).toBe(Math.PI);
		// Still there once the crowd moves on.
		const poses = film(crowd, 30, clock);
		expect(largestMove(poses)).toBe(0);
	});

	it('walks at a quicker pace until it arrives, with its stride keeping up', () => {
		const crowd = crowdOf([member(1, 8)]);
		const clock = { time: 0 };
		crowd.walkTo(0, 9, 8);
		crowd.setPace(0, 2);
		const poses = film(crowd, 60 * 6, clock);
		expect(largestMove(poses)).toBeGreaterThan(WALKER.speed * DT * 1.5);
		expect(largestMove(poses)).toBeLessThanOrEqual(WALKER.speed * DT * 2 + 1e-9);
		expect(largestStep(poses, (p) => p.feet[0])).toBeLessThan(0.05);
		expect(poses.at(-1)?.x).toBeCloseTo(9, 1);
		expect(crowd.avatars[0]?.pace).toBe(1);
	});

	it('foresees where it comes to rest: the end of its walk, or as far as it slides once let go', () => {
		const crowd = crowdOf([member(2, 8)]);
		const clock = { time: 0 };
		expect(crowd.restsAt(0)).toEqual({ x: 2, z: 8 });
		const goal = crowd.walkTo(0, 8, 8);
		expect(crowd.restsAt(0)).toEqual(goal);
		crowd.stop(0);
		crowd.steer(0, 1, 0);
		film(crowd, 60, clock);
		crowd.steer(0, 0, 0);
		const rest = crowd.restsAt(0);
		film(crowd, 120, clock);
		const avatar = crowd.avatars[0];
		expect(avatar?.steer).toBeNull();
		expect(Math.hypot((avatar?.x ?? 0) - rest.x, (avatar?.z ?? 0) - rest.z)).toBeLessThan(0.1);
	});

	it('foresees where it stands still: stepped aside from whoever stands too close before it', () => {
		const crowd = crowdOf([member(2, 8), member(2.2, 8)]);
		crowd.rank(0, 0);
		crowd.rank(1, 1);
		film(crowd, 1, { time: 0 });
		expect(crowd.restsAt(1)).toEqual({ x: centimetres(2 + PERSONAL_SPACE), z: 8 });
		expect(crowd.restsAt(0)).toEqual({ x: 2, z: 8 });
	});

	it('arrives where it was sent to the centimetre, its last step eased', () => {
		const crowd = crowdOf([member(2, 2)]);
		const goal = crowd.walkTo(0, 8.234, 2.567);
		const poses = film(crowd, 60 * 6, { time: 0 });
		expect(crowd.avatars[0]).toMatchObject({ x: centimetres(goal.x), z: centimetres(goal.z) });
		expect(largestMove(poses)).toBeLessThanOrEqual(WALKER.speed * DT + 1e-9);
	});

	it('eases to where it is told to stand, standing up where it sits', () => {
		const crowd = crowdOf([member(2, 2)]);
		const seat = { x: 2, z: 2, facing: 0, height: 0.4 };
		crowd.place(0, 2, 2, seat);
		crowd.standAt(0, 2.12, 2.05);
		const poses = film(crowd, 90, { time: 0 });
		expect(crowd.avatars[0]).toMatchObject({ x: 2.12, z: 2.05, seat: null });
		expect(largestMove(poses)).toBeLessThan(0.02);
	});
});

describe('personal space', () => {
	/** Where each avatar of `crowd` stands. */
	const spots = (crowd: Crowd): [number, number][] => crowd.avatars.map((a) => [a.x, a.z]);

	it('steps the later of two standing on one spot aside, the way their ranks give on every screen', () => {
		// Two screens with the two in another order and at another frame rate: the same spots.
		const one = crowdOf([member(3, 3), member(3, 3)]);
		one.rank(0, 4);
		one.rank(1, 7);
		const two = crowdOf([member(3, 3), member(3, 3)]);
		two.rank(0, 7);
		two.rank(1, 4);
		for (let t = 0; t < 2; t += 1 / 30) one.step(1 / 30, t);
		for (let t = 0; t < 2; t += 1 / 144) two.step(1 / 144, t);
		const [first, later] = one.avatars;
		expect(first).toMatchObject({ x: 3, z: 3 });
		expect(Math.hypot((later?.x ?? 0) - 3, (later?.z ?? 0) - 3)).toBeCloseTo(PERSONAL_SPACE, 2);
		expect(spots(two).reverse()).toEqual(spots(one));
		// Unranked ones too, by the order they came.
		const unranked = crowdOf([member(3, 3), member(3, 3)]);
		film(unranked, 120, { time: 0 });
		expect(unranked.avatars[0]).toMatchObject({ x: 3, z: 3 });
	});

	it('steps the later of several aside from each one before it, keeping off the obstacle', () => {
		// Right by the pillar's side, where stepping aside toward it is blocked.
		const starts = [member(3.2, 5), member(3.1, 5.1), member(3.25, 4.85), member(3, 5.05)];
		for (const m of starts) expect(grid.isFree(m.x, m.z)).toBe(true);
		const crowd = crowdOf(starts);
		crowd.avatars.forEach((a, i) => crowd.rank(a.id, i));
		film(crowd, 180, { time: 0 });
		const all = crowd.avatars;
		for (let i = 0; i < all.length; i++) {
			const a = all[i];
			expect(a && grid.isFree(a.x, a.z)).toBe(true);
			for (let j = i + 1; j < all.length; j++) {
				const b = all[j];
				const d = Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0));
				expect(d).toBeGreaterThan(PERSONAL_SPACE - 0.02);
			}
		}
		expect(all[0]).toMatchObject({ x: 3.2, z: 5 });
	});

	it('goes back to where it stood once whoever it stepped aside for is gone, but one who stays stays', () => {
		for (const stays of [false, true]) {
			const crowd = crowdOf([{ ...member(3, 3), stays }, member(3.2, 3)]);
			crowd.rank(0, 1);
			crowd.rank(1, 0);
			film(crowd, 90, { time: 0 });
			const aside = { x: crowd.avatars[0]?.x, z: crowd.avatars[0]?.z };
			expect(aside.x).not.toBe(3);
			crowd.remove(1);
			film(crowd, 90, { time: 0 });
			expect(crowd.avatars[0]).toMatchObject(stays ? aside : { x: 3, z: 3 });
		}
	});

	it('walks one sent within personal space of someone standing there into it, then parts them', () => {
		const crowd = crowdOf([member(3, 3), member(8, 3)]);
		crowd.rank(0, 0);
		crowd.rank(1, 1);
		let arrived = false;
		crowd.walkTo(1, 3.3, 3, () => (arrived = true));
		film(crowd, 60 * 5, { time: 0 });
		expect(arrived).toBe(true);
		// The one who stood stays, and the one who came, later in the order, steps aside.
		expect(crowd.avatars[0]).toMatchObject({ x: 3, z: 3 });
		expect(crowd.avatars[1]).toMatchObject({ x: centimetres(3 + PERSONAL_SPACE), z: 3 });
	});

	it('walks one around whoever stands in its way, who stays where they stand', () => {
		const crowd = crowdOf([member(4, 2.5), member(1, 2.5)]);
		crowd.walkTo(1, 7, 2.5);
		film(crowd, 60 * 6, { time: 0 });
		expect(crowd.avatars[0]).toMatchObject({ x: 4, z: 2.5 });
		expect(crowd.avatars[1]?.x).toBeCloseTo(7, 1);
	});

	it('never steps aside through what stands in the way, however thin', () => {
		// A post much thinner than personal space: only the four cells round it are blocked.
		const posted = createNavGrid(BOX, [{ kind: 'circle', x: 5, z: 5, r: 0.05 }], 0.2, 0.2);
		const first = { x: 4.5, z: 5.05 };
		const later = { x: 4.7, z: 5.05 };
		// Straight on, out of the first one's way, ends past the post, on free ground.
		const straight = { x: first.x + PERSONAL_SPACE, z: first.z };
		expect(posted.isFree(later.x, later.z) && posted.isFree(straight.x, straight.z)).toBe(true);
		expect(posted.lineFree(later, straight)).toBe(false);
		const crowd = createCrowd({
			members: [member(first.x, first.z), member(later.x, later.z)],
			grid: posted,
			ground: flat,
			random: createRandom(1),
		});
		crowd.rank(0, 0);
		crowd.rank(1, 1);
		for (let time = DT; time < 3; time += DT) {
			crowd.step(DT, time);
			const stepped = crowd.avatars[1];
			expect(stepped && posted.isFree(stepped.x, stepped.z), `${stepped?.x}, ${stepped?.z}`).toBe(
				true,
			);
		}
		const [a, b] = crowd.avatars;
		expect(a).toMatchObject(first);
		expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0))).toBeCloseTo(
			PERSONAL_SPACE,
			2,
		);
	});

	it('never leaves two on their way to their seats stuck on one another, head-on: they pass, and each sits', () => {
		// Along one line, as two who trade sides of a table walk: pushed apart, each would keep the
		// other back for good.
		const seat = (x: number) => ({ x, z: 2.5, facing: 0, height: 0.4 });
		const crowd = crowdOf([member(1, 2.5), member(8.5, 2.5)]);
		crowd.sit(0, seat(8));
		crowd.sit(1, seat(1.5));
		film(crowd, 60 * 20, { time: 0 });
		const [a, b] = crowd.avatars;
		expect(a?.x).toBeCloseTo(8, 1);
		expect(b?.x).toBeCloseTo(1.5, 1);
		expect(a?.sit.value).toBeCloseTo(1, 2);
		expect(b?.sit.value).toBeCloseTo(1, 2);
	});

	it('steps neither a walker aside nor anyone for one: they pass', () => {
		// Standing on one another.
		const crowd = crowdOf([member(3, 3), member(3.1, 3, PLAYER, true)]);
		crowd.rank(0, 5);
		crowd.lead(1, { at: { x: 3.1, z: 3 }, way: null });
		film(crowd, 120, { time: 0 });
		expect(crowd.avatars[0]).toMatchObject({ x: 3, z: 3 });
		expect(crowd.avatars[1]).toMatchObject({ x: 3.1, z: 3 });
		// Walking into one, the player goes on as if it weren't there, and it stays.
		const walked = crowdOf([member(1, 3), member(4, 3, PLAYER, true)]);
		walked.lead(1, { at: { x: 4, z: 3 }, way: null });
		walked.walkTo(0, 7, 3);
		film(walked, 60 * 6, { time: 0 });
		expect(walked.avatars[0]?.x).toBeCloseTo(7, 1);
		expect(walked.avatars[0]?.z).toBeCloseTo(3, 2);
		expect(walked.avatars[1]).toMatchObject({ x: 4, z: 3 });
		// Led through one standing, it goes on, and they stay.
		const through = crowdOf([member(4, 3), member(1, 3, PLAYER, true)]);
		const clock = { time: 0 };
		for (let x = 1; x <= 7; x += 0.02) {
			through.lead(1, { at: { x, z: 3 }, way: { x: 1, z: 0 } });
			film(through, 1, clock);
			expect(through.avatars[1]).toMatchObject({ x, z: 3 });
		}
		film(through, 60, clock);
		expect(through.avatars[0]).toMatchObject({ x: 4, z: 3 });
	});
});

describe('walkers', () => {
	it('stand where they’re led, and walk the way they’re led at their pace, their legs keeping up', () => {
		const crowd = crowdOf([member(2, 2, PLAYER, true)]);
		const walker = crowd.avatars[0];
		const clock = { time: 0 };
		// Led along +x at their pace, a step each frame.
		for (let frame = 1; frame <= 60; frame++) {
			const at = { x: 2 + WALKER.speed * DT * frame, z: 2 };
			crowd.lead(0, { at, way: { x: 1, z: 0 } });
			film(crowd, 1, clock);
			expect(walker).toMatchObject(at);
		}
		expect(walker?.speed.value).toBeCloseTo(WALKER.speed, 1);
		expect(walker?.facing.goal).toBeCloseTo(facing(0, 0, 1, 0), 6);
		expect(walker?.lean.goal).toBeGreaterThan(0);
		const stride = walker?.stride ?? 0;
		// Led to stand where they got to, they stop there, their legs settling.
		const there = { x: 3.15, z: 2 };
		expect(walker?.x).toBeCloseTo(there.x, 9);
		crowd.lead(0, { at: there, way: null });
		film(crowd, 60, clock);
		expect(walker).toMatchObject(there);
		expect(walker?.speed.value).toBeCloseTo(0, 2);
		expect(walker?.lean.goal).toBe(0);
		expect(walker?.stride).toBeGreaterThan(stride);
	});

	it('standing, step aside for a walker before them, and for nobody else', () => {
		const crowd = crowdOf([
			member(3, 2),
			member(7.5, 2, PLAYER, true),
			member(7.5, 2, PLAYER, true),
			member(3.1, 2, PLAYER, true),
		]);
		crowd.rank(0, 0);
		for (const id of [1, 2, 3]) crowd.rank(id, id - 1);
		for (const id of [1, 2]) crowd.lead(id, { at: { x: 7.5, z: 2 }, way: null });
		crowd.lead(3, { at: { x: 3.1, z: 2 }, way: null });
		film(crowd, 120, { time: 0 });
		const [player, first, later, onPlayer] = crowd.avatars;
		// Of two led to one spot, the later in the order steps aside, and the earlier stays.
		expect(first).toMatchObject({ x: 7.5, z: 2 });
		const apart = Math.hypot((later?.x ?? 0) - 7.5, (later?.z ?? 0) - 2);
		expect(apart).toBeGreaterThan(PERSONAL_SPACE - 0.02);
		expect(apart).toBeLessThan(PERSONAL_SPACE + 0.02);
		// One led onto a player stays, and so does the player.
		expect(player).toMatchObject({ x: 3, z: 2 });
		expect(onPlayer).toMatchObject({ x: 3.1, z: 2 });
	});

	it('set off from a step aside catching up with where they’re led, at twice their pace at most', () => {
		const crowd = crowdOf([member(7.5, 2, PLAYER, true), member(7.5, 2, PLAYER, true)]);
		crowd.rank(0, 0);
		crowd.rank(1, 1);
		for (const id of [0, 1]) crowd.lead(id, { at: { x: 7.5, z: 2 }, way: null });
		const clock = { time: 0 };
		film(crowd, 120, clock);
		const walker = crowd.avatars[1];
		let last = { x: walker?.x ?? 0, z: walker?.z ?? 0 };
		expect(Math.hypot(last.x - 7.5, last.z - 2)).toBeGreaterThan(0.6);
		// Led off from the spot it stepped aside from, along -x at its pace.
		let caught = 0;
		for (let frame = 1; frame <= 60; frame++) {
			const at = { x: 7.5 - WALKER.speed * DT * frame, z: 2 };
			crowd.lead(1, { at, way: { x: -1, z: 0 } });
			film(crowd, 1, clock);
			const here = { x: walker?.x ?? 0, z: walker?.z ?? 0 };
			expect(Math.hypot(here.x - last.x, here.z - last.z)).toBeLessThan(
				2 * WALKER.speed * DT + 1e-9,
			);
			if (!caught && here.x === at.x && here.z === at.z) caught = frame;
			if (caught) expect(here).toEqual(at);
			last = here;
		}
		expect(caught).toBeGreaterThan(1);
		expect(caught * DT).toBeLessThan(1);
	});

	it('stay where they are once nobody leads them, and are no longer led once stopped or put', () => {
		const crowd = crowdOf([member(2, 2, PLAYER, true), member(8, 8, PLAYER, true)]);
		film(crowd, 60 * 20, { time: 0 });
		expect(crowd.avatars[0]).toMatchObject({ x: 2, z: 2 });
		expect(crowd.avatars[1]).toMatchObject({ x: 8, z: 8 });
		crowd.lead(0, { at: { x: 3, z: 2 }, way: { x: 1, z: 0 } });
		crowd.stop(0);
		crowd.lead(1, { at: { x: 7, z: 8 }, way: { x: -1, z: 0 } });
		crowd.place(1, 8, 9);
		film(crowd, 60, { time: 0 });
		expect(crowd.avatars[0]).toMatchObject({ x: 2, z: 2 });
		expect(crowd.avatars[1]).toMatchObject({ x: 8, z: 9 });
	});
});

describe("strolling past the table's seats", () => {
	const plaza = createPlazaGrid();
	const seats = TABLES.flatMap((table) => table.seats);
	/** The least a stroll keeps from a seat's footprint: the clearance, but for half a cell's diagonal. */
	const KEEPS = 0.38 - (plaza.cell * Math.SQRT2) / 2;
	const toSeats = (at: { x: number; z: number }): number =>
		Math.min(...SEAT_FOOTPRINTS.map((seat) => distanceTo(seat, at.x, at.z)));
	it('one told to stroll goes round the seats, still sits in its own, and strolls off from it', () => {
		const crowd = createCrowd({
			members: [member(-1.4, -3.8)],
			grid: plaza,
			ground: flat,
			random: createRandom(1),
		});
		const avatar = crowd.avatars[0];
		const clock = { time: 0 };
		crowd.setStrolls(0, true);
		// Into the table's curve, from behind its row: round an end, never over a seat.
		let arrived = false;
		crowd.walkTo(0, -1.4, 0.3, () => (arrived = true));
		const there = film(crowd, 60 * 20, clock);
		expect(arrived).toBe(true);
		expect(Math.min(...there.map(toSeats))).toBeGreaterThanOrEqual(KEEPS);
		// Its seat, a walk to sit: it gets there, and sits.
		const seat = seats[0] ?? { x: 0, z: 0, facing: 0, height: 0 };
		crowd.sit(0, seat);
		film(crowd, 60 * 20, clock);
		expect(avatar?.x).toBeCloseTo(seat.x, 1);
		expect(avatar?.z).toBeCloseTo(seat.z, 1);
		expect(avatar?.sit.value).toBeCloseTo(1, 2);
		// Up and off to stroll again: out of its own seat, and from there round the others.
		const goal = crowd.walkTo(0, 3.6, 0.5);
		expect(toSeats(goal)).toBeGreaterThanOrEqual(KEEPS);
		const away = film(crowd, 60 * 20, clock);
		const out = away.findIndex((p) => Math.hypot(p.x - seat.x, p.z - seat.z) > 0.8);
		expect(out).toBeGreaterThan(0);
		expect(Math.min(...away.slice(out).map(toSeats))).toBeGreaterThanOrEqual(KEEPS);
		expect(avatar?.x).toBeCloseTo(goal.x, 2);
		expect(avatar?.z).toBeCloseTo(goal.z, 2);
	});
});

describe("moving a seat along at the plaza's table", () => {
	it('whoever moves a seat as one before them leaves or comes in sits in their new one', () => {
		// The seats go from the middle outward on either side in turn, so each one moving a seat
		// crosses the table's front, some one way and some the other.
		const plaza = createPlazaGrid();
		const seats = TABLES[0]?.seats ?? [];
		for (let count = 3; count <= 8; count++) {
			for (let at = 0; at < count - 1; at++) {
				for (const leaves of [true, false]) {
					const members = seats.slice(0, count).map((seat) => member(seat.x, seat.z));
					const crowd = createCrowd({
						members,
						grid: plaza,
						ground: flat,
						random: createRandom(1),
					});
					seats.slice(0, count).forEach((seat, i) => crowd.place(i, seat.x, seat.z, seat));
					const clock = { time: 0 };
					film(crowd, 60, clock);
					const moving: number[] = [];
					for (let i = 0; i < count; i++) {
						if (leaves && i === at) continue;
						const to = leaves ? (i > at ? i - 1 : i) : i >= at ? i + 1 : i;
						const seat = seats[to];
						if (to === i || !seat) continue;
						crowd.sit(i, seat);
						moving.push(i);
					}
					if (leaves) crowd.walkTo(at, 0, -6);
					film(crowd, 60 * 15, clock);
					const standing = moving.filter((i) => (crowd.avatars[i]?.sit.value ?? 0) < 0.99);
					expect(standing, `${count} seated, ${leaves ? 'leaves' : 'comes in'} at ${at}`).toEqual(
						[],
					);
				}
			}
		}
	});
});

describe('blinking', () => {
	it('blinks every few seconds', () => {
		const crowd = crowdOf([member(2, 2)]);
		const poses = film(crowd, 60 * 20, { time: 0 });
		let blinks = 0;
		for (let i = 1; i < poses.length; i++)
			if ((poses[i]?.eyes ?? 1) < 0.5 && (poses[i - 1]?.eyes ?? 1) >= 0.5) blinks++;
		expect(blinks).toBeGreaterThanOrEqual(3);
		expect(blinks).toBeLessThanOrEqual(8);
	});
});

describe('cues', () => {
	// Three seated around a spot, as at a table, each facing its middle.
	const middle = { x: 2, z: 8 };
	const seatAt = (angle: number) => {
		const x = middle.x + Math.cos(angle) * 1.5;
		const z = middle.z + Math.sin(angle) * 1.5;
		return { x, z, facing: facing(x, z, middle.x, middle.z), height: 0 };
	};
	const seats = [seatAt(-Math.PI / 2), seatAt(-Math.PI / 2 - 0.6), seatAt(-Math.PI / 2 + 0.6)];
	/** The three seated, at rest. */
	function seated(): { crowd: Crowd; clock: { time: number } } {
		const crowd = crowdOf(seats.map((s) => member(s.x, s.z)));
		seats.forEach((seat, i) => crowd.place(i, seat.x, seat.z, seat));
		const clock = { time: 0 };
		film(crowd, 10, clock);
		return { crowd, clock };
	}

	it('points at another, turning part of the way and raising the arm on their side, with no jump', () => {
		const { crowd, clock } = seated();
		const [me, left, right] = [crowd.avatars[0], seats[1], seats[2]];
		if (!me || !left || !right) throw new Error('no seats');
		crowd.cue(0, { ...NO_CUE, pointAt: 2 });
		const poses = film(crowd, 90, clock);
		const aim = aimAt(me, seats[0]?.facing ?? 0, right);
		const last = poses.at(-1);
		expect(wrapAngle((last?.facing ?? 0) - aim.facing)).toBeCloseTo(0, 2);
		expect(last?.arms[aim.arm]).toBeCloseTo(ARM.point, 2);
		expect(last?.reach[aim.arm]).toBeCloseTo(aim.reach, 2);
		expect(last?.arms[1 - aim.arm]).toBeCloseTo(ARM.seated, 2);
		// Another target mid-way bends the motion from where it is, to the other side.
		crowd.cue(0, { ...NO_CUE, pointAt: 1 });
		film(crowd, 6, clock, poses);
		crowd.cue(0, NO_CUE);
		film(crowd, 120, clock, poses);
		expect(largestStep(poses, (p) => p.facing, true)).toBeLessThan(0.25);
		expect(largestStep(poses, (p) => p.arms[0])).toBeLessThan(0.25);
		expect(largestStep(poses, (p) => p.arms[1])).toBeLessThan(0.25);
		expect(largestStep(poses, (p) => p.reach[0])).toBeLessThan(0.25);
		expect(largestStep(poses, (p) => p.reach[1])).toBeLessThan(0.25);
		// With no cue, the arms are at its sides, as it sits, and it faces its seat's way again.
		expect(poses.at(-1)?.arms).toEqual([
			expect.closeTo(ARM.seated, 2),
			expect.closeTo(ARM.seated, 2),
		]);
		expect(poses.at(-1)?.reach[1]).toBeCloseTo(0, 2);
		expect(wrapAngle((poses.at(-1)?.facing ?? 0) - (seats[0]?.facing ?? 0))).toBeCloseTo(0, 2);
	});

	it('rests its arms at its sides as it sits, whatever its design holds, and as before once up', () => {
		const waving: Design = { ...PLAYER, arms: [ARM.up, ARM.down] };
		const crowd = crowdOf([member(1, 8, waving)]);
		const clock = { time: 0 };
		const poses = film(crowd, 30, clock);
		expect(poses.at(-1)?.arms).toEqual([expect.closeTo(ARM.up, 2), expect.closeTo(ARM.down, 2)]);
		crowd.sit(0, { x: 1, z: 6, facing: 0, height: 0 });
		film(crowd, 200, clock, poses);
		expect(poses.at(-1)?.arms).toEqual([
			expect.closeTo(ARM.seated, 2),
			expect.closeTo(ARM.seated, 2),
		]);
		crowd.stand(0);
		film(crowd, 120, clock, poses);
		expect(poses.at(-1)?.arms).toEqual([expect.closeTo(ARM.up, 2), expect.closeTo(ARM.down, 2)]);
		expect(largestStep(poses, (p) => p.arms[0])).toBeLessThan(0.25);
	});

	it('stands out, rising and turning to where it is told, and sits back as it was', () => {
		const { crowd, clock } = seated();
		const eye = { x: 12, z: 2 };
		crowd.cue(0, { ...NO_CUE, standOut: eye });
		const poses = film(crowd, 90, clock);
		const me = crowd.avatars[0];
		expect(poses.at(-1)?.y).toBeCloseTo(LIFT, 2);
		expect(
			wrapAngle((poses.at(-1)?.facing ?? 0) - facing(me?.x ?? 0, me?.z ?? 0, eye.x, eye.z)),
		).toBeCloseTo(0, 2);
		crowd.cue(0, NO_CUE);
		film(crowd, 120, clock, poses);
		expect(poses.at(-1)?.y).toBeCloseTo(0, 2);
		expect(wrapAngle((poses.at(-1)?.facing ?? 0) - (seats[0]?.facing ?? 0))).toBeCloseTo(0, 2);
		expect(largestStep(poses, (p) => p.y)).toBeLessThan(0.05);
		expect(largestStep(poses, (p) => p.facing, true)).toBeLessThan(0.25);
	});

	it('holds a gesture while it stands still, and its arms down while it walks', () => {
		const crowd = crowdOf([member(1, 8)]);
		const clock = { time: 0 };
		crowd.cue(0, { ...NO_CUE, gesture: { arms: [ARM.up, ARM.up], lean: -0.1 } });
		const poses = film(crowd, 60, clock);
		expect(poses.at(-1)?.arms[0]).toBeCloseTo(ARM.up, 2);
		expect(poses.at(-1)?.lean).toBeCloseTo(-0.1, 2);
		crowd.walkTo(0, 8, 8);
		film(crowd, 30, clock, poses);
		expect(poses.at(-1)?.arms[0]).toBeLessThan(ARM.out);
		expect(largestStep(poses, (p) => p.arms[0])).toBeLessThan(0.25);
		expect(largestStep(poses, (p) => p.lean)).toBeLessThan(0.02);
	});

	it('points once it has walked to its seat, and never at someone gone', () => {
		const crowd = crowdOf([member(1, 8), member(3, 8)]);
		const clock = { time: 0 };
		const seat = { x: 1, z: 6, facing: 0, height: 0 };
		crowd.sit(0, seat);
		crowd.cue(0, { ...NO_CUE, pointAt: 1 });
		const poses = film(crowd, 10, clock);
		expect(Math.max(...poses.map((p) => p.arms[1]))).toBeLessThan(ARM.out);
		film(crowd, 200, clock, poses);
		expect(poses.at(-1)?.arms[1]).toBeCloseTo(ARM.point, 2);
		crowd.remove(1);
		film(crowd, 120, clock, poses);
		expect(poses.at(-1)?.arms[1]).toBeCloseTo(ARM.seated, 2);
		expect(wrapAngle(poses.at(-1)?.facing ?? 1)).toBeCloseTo(0, 2);
	});

	it('turns, once no cue turns it, the way it was told to face meanwhile', () => {
		const crowd = crowdOf([member(1, 8), member(3, 8)]);
		const clock = { time: 0 };
		const [me, other] = crowd.avatars;
		if (!me || !other) throw new Error('no avatars');
		crowd.cue(0, { ...NO_CUE, pointAt: 1 });
		film(crowd, 60, clock);
		// Told to face away meanwhile, it points from there, part of the way, as from any way.
		crowd.face(0, Math.PI);
		const poses = film(crowd, 90, clock);
		expect(wrapAngle((poses.at(-1)?.facing ?? 0) - aimAt(me, Math.PI, other).facing)).toBeCloseTo(
			0,
			2,
		);
		crowd.cue(0, NO_CUE);
		film(crowd, 120, clock, poses);
		expect(wrapAngle((poses.at(-1)?.facing ?? 0) - Math.PI)).toBeCloseTo(0, 2);
		expect(largestStep(poses, (p) => p.facing, true)).toBeLessThan(0.25);
	});
});
