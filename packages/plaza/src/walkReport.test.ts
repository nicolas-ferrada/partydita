import { describe, expect, it } from 'vitest';
import { centimetres } from '@partydita/protocol';
import { PLAYER_GAIT } from './avatars/gait';
import { createCrowd, NO_CUE, PERSONAL_SPACE, type AvatarView } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { facing as facingToward, wrapAngle } from './blend';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { createRandom } from './random';
import { TABLES, tableOf } from './tables';
import {
	facingOfHeading,
	headingOf,
	headingOfFacing,
	headingWay,
	type Place,
	type Walk,
} from './walk';
import { createWalkReport, STEERED_EVERY } from './walkReport';

const DT = 1 / 60;
const START = { x: 3.5, z: 1.8 };

/** Which way the player faces of their own accord, as a walk's heading. */
const facingOf = (a: AvatarView): number => headingOfFacing(a.turned ?? a.facing.goal);

/** Half a degree, in radians, and a hair: how far a way to face may turn as the room rounds it. */
const HALF_DEGREE = (0.5 * Math.PI) / 180 + 1e-9;

/** Whether `at` is within a frame's step of `place`. */
const near = (at: Place | undefined, place: Place): boolean =>
	at !== undefined && Math.hypot(at.x - place.x, at.z - place.z) < 0.05;

/** The player on the plaza, and every walk the report tells of them. */
function setUp() {
	const crowd = createCrowd({
		members: [
			{ design: PLAYER, ...START, facing: 0, wanders: false, gait: PLAYER_GAIT, stays: true },
		],
		grid: createPlazaGrid(),
		ground: groundHeight,
		random: createRandom(1),
		wander: false,
	});
	const told: Walk[] = [];
	const report = createWalkReport(crowd, 0, TABLES, (walk) => told.push(walk));
	let time = 0;
	const run = (seconds: number): void => {
		for (let t = 0; t < seconds - 1e-9; t += DT) {
			time += DT;
			crowd.step(DT, time);
			report.update(DT);
		}
	};
	const player = crowd.avatars[0];
	if (!player) throw new Error('no player');
	return { crowd, report, told, run, player };
}

describe('headingOf and headingWay', () => {
	it('count degrees from +x toward +z, from 0 up to 360, and back', () => {
		expect(headingOf(1, 0)).toBe(0);
		expect(headingOf(0, 1)).toBeCloseTo(90);
		expect(headingOf(-1, 0)).toBeCloseTo(180);
		expect(headingOf(0, -1)).toBeCloseTo(270);
		for (const heading of [0, 45, 135, 300]) {
			const way = headingWay(heading);
			expect(Math.hypot(way.x, way.z)).toBeCloseTo(1);
			expect(headingOf(way.x, way.z)).toBeCloseTo(heading);
		}
	});
});

describe('headingOfFacing and facingOfHeading', () => {
	it('turn the way the crowd faces, in radians from +z, into a heading and back', () => {
		// Facing +z, toward the plaza view's camera, is a heading of 90, and facing +x, of 0.
		expect(headingOfFacing(0)).toBeCloseTo(90);
		expect(headingOfFacing(Math.PI / 2)).toBeCloseTo(0);
		expect(headingOfFacing(Math.PI)).toBeCloseTo(270);
		expect(headingOfFacing(-Math.PI / 2)).toBeCloseTo(180);
		expect(facingOfHeading(90)).toBeCloseTo(0);
		expect(facingOfHeading(0)).toBeCloseTo(Math.PI / 2);
		for (let facing = -7; facing <= 7; facing += 0.37) {
			const heading = headingOfFacing(facing);
			expect(heading).toBeGreaterThanOrEqual(0);
			expect(heading).toBeLessThanOrEqual(360);
			// Along the heading's own way.
			const way = headingWay(heading);
			expect(wrapAngle(facingToward(0, 0, way.x, way.z) - facing)).toBeCloseTo(0, 9);
			expect(wrapAngle(facingOfHeading(heading) - facing)).toBeCloseTo(0, 9);
			// Sent as the room takes it, a whole degree, it's drawn within half a degree of it.
			const sent = Math.round(heading) % 360;
			expect(Math.abs(wrapAngle(facingOfHeading(sent) - facing))).toBeLessThan(HALF_DEGREE);
		}
	});
});

describe('createWalkReport', () => {
	it('tells where the player stands now, and nothing while they stand still', () => {
		const { report, told, run } = setUp();
		expect(report.now()).toEqual({ kind: 'standing', at: START, facing: headingOfFacing(0) });
		run(3);
		expect(told).toEqual([]);
	});

	it("tells a tap's destination once, and stopping there", () => {
		const { crowd, told, run, player } = setUp();
		const to = crowd.walkTo(0, 9, 1);
		run(DT);
		expect(told).toHaveLength(1);
		expect(told[0]).toMatchObject({ kind: 'walking', to });
		expect(near(told[0]?.at, START)).toBe(true);
		run(3);
		expect(player.path).toHaveLength(0);
		expect(told).toHaveLength(2);
		expect(told[1]).toEqual({
			kind: 'standing',
			at: { x: player.x, z: player.z },
			facing: facingOf(player),
		});
	});

	it('tells a new heading, but not a tremble, and where a steered player is every second', () => {
		const { crowd, told, run } = setUp();
		crowd.steer(0, 0, 1);
		run(DT);
		expect(told).toHaveLength(1);
		expect(told[0]).toMatchObject({ kind: 'steered', heading: 90 });
		expect(near(told[0]?.at, START)).toBe(true);
		run(2.5);
		// Told again each second, from where they've got to.
		expect(told).toHaveLength(3);
		const [, second, third] = told;
		expect(second?.at.z).toBeGreaterThan(START.z + 1);
		expect(third?.at.z).toBeGreaterThan((second?.at.z ?? 0) + 2);
		// A stick trembling a fraction of a degree.
		const tremble = headingWay(90.4);
		crowd.steer(0, tremble.x, tremble.z);
		run(DT);
		expect(told).toHaveLength(3);
		crowd.steer(0, 1, 0);
		run(DT);
		expect(told).toHaveLength(4);
		expect(told[3]).toMatchObject({ kind: 'steered', heading: 0 });
		// None goes more than a second without one while steered.
		run(STEERED_EVERY * 0.9);
		expect(told).toHaveLength(4);
		run(STEERED_EVERY * 0.2);
		expect(told).toHaveLength(5);
	});

	it('tells stopping once let go, with where the player comes to rest, and once rested, where', () => {
		const { crowd, told, run, player } = setUp();
		crowd.steer(0, 0, 1);
		run(1);
		crowd.steer(0, 0, 0);
		run(DT);
		const stop = told.at(-1);
		const stopped = told.length;
		expect(stop?.kind).toBe('standing');
		// Nothing while they slide on, wherever it's foreseen to end meanwhile.
		run(0.1);
		expect(player.steer).not.toBeNull();
		expect(told).toHaveLength(stopped);
		run(2);
		expect(player.steer).toBeNull();
		// Where they did come to rest, to the centimetre, told once more where it isn't as foreseen.
		expect(told.length - stopped).toBeLessThanOrEqual(1);
		const rest = told.at(-1);
		expect(rest).toEqual({
			kind: 'standing',
			at: { x: player.x, z: player.z },
			facing: facingOf(player),
		});
		// Facing the way they were steered.
		expect(facingOf(player)).toBeCloseTo(90);
		expect(player.x).toBe(centimetres(player.x));
		expect(player.z).toBe(centimetres(player.z));
		expect(Math.hypot((stop?.at.x ?? 0) - player.x, (stop?.at.z ?? 0) - player.z)).toBeLessThan(
			0.1,
		);
		run(3);
		expect(told.at(-1)).toBe(rest);
	});

	it('tells once where the player steps aside to for someone before them who stands too close', () => {
		const { crowd, told, run, player } = setUp();
		crowd.rank(0, 1);
		run(1);
		expect(told).toEqual([]);
		const other = crowd.add({
			...START,
			design: PLAYER,
			facing: 0,
			wanders: false,
			gait: PLAYER_GAIT,
		});
		crowd.rank(other.id, 0);
		run(2);
		expect(told).toHaveLength(1);
		expect(told[0]).toEqual({
			kind: 'standing',
			at: { x: player.x, z: player.z },
			facing: facingOf(player),
		});
		expect(Math.hypot(player.x - START.x, player.z - START.z)).toBeCloseTo(PERSONAL_SPACE, 2);
		// Once they're gone, the player stays where they stepped aside to, and says nothing more.
		crowd.remove(other.id);
		run(2);
		expect(told).toHaveLength(1);
		expect(told[0]?.at).toEqual({ x: player.x, z: player.z });
	});

	it('tells now, with no frame, where the player stands if it was not told, rested or not', () => {
		const { crowd, report, told, run, player } = setUp();
		crowd.steer(0, 0, 1);
		run(1);
		crowd.steer(0, 0, 0);
		run(DT);
		const stopped = told.length;
		run(DT);
		crowd.stop(0);
		report.tellNow();
		expect(told).toHaveLength(stopped + 1);
		expect(told.at(-1)).toEqual({
			kind: 'standing',
			at: { x: centimetres(player.x), z: centimetres(player.z) },
			facing: facingOf(player),
		});
		// Nothing more where nothing changed.
		report.tellNow();
		expect(told).toHaveLength(stopped + 1);
	});

	it('tells nothing of the player standing still while someone after them stands too close', () => {
		const { crowd, told, run } = setUp();
		crowd.rank(0, 0);
		const other = crowd.add({
			...START,
			design: PLAYER,
			facing: 0,
			wanders: false,
			gait: PLAYER_GAIT,
		});
		crowd.rank(other.id, 1);
		run(3);
		expect(told).toEqual([]);
	});

	it('tells which way the player turns where they stand, once, but not less than a degree', () => {
		const { crowd, told, run } = setUp();
		// To the camera, as their profile turns them, or to the ball they kick.
		crowd.face(0, 2.6);
		run(DT);
		expect(told).toEqual([{ kind: 'standing', at: START, facing: headingOfFacing(2.6) }]);
		// Once, and not again on each frame of the turn.
		run(1);
		expect(told).toHaveLength(1);
		crowd.face(0, 2.6 + HALF_DEGREE);
		run(1);
		expect(told).toHaveLength(1);
		crowd.face(0, -1);
		run(DT);
		expect(told).toHaveLength(2);
		expect(told[1]).toEqual({ kind: 'standing', at: START, facing: headingOfFacing(-1) });
	});

	it('tells the way the player faces of their own accord, never a cue’s turn', () => {
		const { crowd, told, run, player } = setUp();
		// A game's cue has them stand out, turned to a spot, which every screen shows anyway.
		crowd.cue(0, { ...NO_CUE, standOut: { x: START.x + 3, z: START.z - 2 } });
		run(1);
		expect(told).toEqual([]);
		// Turned meanwhile, that's the way they face once it ends.
		crowd.face(0, -2);
		run(DT);
		expect(told).toEqual([{ kind: 'standing', at: START, facing: headingOfFacing(-2) }]);
		crowd.cue(0, NO_CUE);
		run(1);
		expect(told).toHaveLength(1);
		expect(wrapAngle(player.facing.value + 2)).toBeCloseTo(0, 2);
	});

	it('tells sitting at a seat, with the table and the seat, and standing up', () => {
		const { crowd, told, run, player } = setUp();
		const table = tableOf('games');
		const seat = table.seats[2];
		if (!seat) throw new Error('no seat');
		crowd.sit(0, seat);
		run(DT);
		expect(told).toHaveLength(1);
		expect(told[0]).toMatchObject({ kind: 'sitting', seat: { table: 'games', seat: 2 } });
		expect(near(told[0]?.at, START)).toBe(true);
		// Arriving and sitting down says nothing new.
		run(6);
		expect(player.sit.value).toBeCloseTo(1, 2);
		expect(told).toHaveLength(1);
		crowd.stand(0);
		run(DT);
		expect(told).toHaveLength(2);
		expect(told[1]?.kind).toBe('standing');
		expect(near(told[1]?.at, seat)).toBe(true);
	});
});
