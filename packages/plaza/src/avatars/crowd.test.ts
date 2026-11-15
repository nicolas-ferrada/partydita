import { describe, expect, it } from 'vitest';
import { facing, wrapAngle } from '../blend';
import { createNavGrid, type Obstacle } from '../nav/grid';
import { createPlazaGrid } from '../nav/walkable';
import { createRandom } from '../random';
import { aimAt } from './aim';
import { createCrowd, LIFT, NO_CUE, type Crowd, type Member } from './crowd';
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

function crowdOf(members: readonly Member[], wander = true, seed = 1): Crowd {
	return createCrowd({ members, grid, ground: flat, random: createRandom(seed), wander });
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
				wander: false,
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
			wander: true,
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
		const crowd = crowdOf([member(3, 3, PLAYER, true), member(3.1, 3, PLAYER, true)], false);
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

	it("eases apart two of the room's members told to stand on one spot", () => {
		const yielding = (x: number): Member => ({ ...member(x, 3), yields: true });
		const crowd = crowdOf([yielding(3), yielding(3.05)], false);
		film(crowd, 120, { time: 0 });
		const [a, b] = crowd.avatars;
		expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.z ?? 0) - (b?.z ?? 0))).toBeGreaterThan(0.6);
	});
});

describe('walkers', () => {
	const walkers = (): Member[] => [member(2, 2, PLAYER, true), member(8, 8, PLAYER, true)];

	it('stroll about on their own', () => {
		const crowd = crowdOf(walkers());
		film(crowd, 60 * 20, { time: 0 });
		const [a] = crowd.avatars;
		expect(Math.hypot((a?.x ?? 0) - 2, (a?.z ?? 0) - 2)).toBeGreaterThan(0.5);
	});

	it('stand still when the player asked for less motion', () => {
		const crowd = crowdOf(walkers(), false);
		film(crowd, 60 * 20, { time: 0 });
		const [a, b] = crowd.avatars;
		expect(a?.x).toBe(2);
		expect(a?.z).toBe(2);
		expect(b?.x).toBe(8);
		expect(b?.z).toBe(8);
	});

	it('stroll the same way for the same seed', () => {
		const one = crowdOf(walkers(), true, 9);
		const two = crowdOf(walkers(), true, 9);
		film(one, 600, { time: 0 });
		film(two, 600, { time: 0 });
		expect(one.avatars.map((a) => [a.x, a.z])).toEqual(two.avatars.map((a) => [a.x, a.z]));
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
});
