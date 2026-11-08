import { describe, expect, it } from 'vitest';
import { PLAYER_GAIT } from './avatars/avatars';
import { createCrowd } from './avatars/crowd';
import { PLAYER } from './avatars/design';
import { createPlazaGrid, groundHeight } from './nav/walkable';
import { createRandom } from './random';
import { TABLES, tableOf } from './tables';
import { headingOf, headingWay, type Place, type Walk } from './walk';
import { createWalkReport, STEERED_EVERY } from './walkReport';

const DT = 1 / 60;
const START = { x: 6, z: -1 };

/** Whether `at` is within a frame's step of `place`. */
const near = (at: Place | undefined, place: Place): boolean =>
	at !== undefined && Math.hypot(at.x - place.x, at.z - place.z) < 0.05;

/** The player on the plaza, and every walk the report tells of them. */
function setUp() {
	const crowd = createCrowd({
		members: [{ design: PLAYER, ...START, facing: 0, wanders: false, gait: PLAYER_GAIT }],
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

describe('createWalkReport', () => {
	it('tells where the player stands now, and nothing while they stand still', () => {
		const { report, told, run } = setUp();
		expect(report.now()).toEqual({ kind: 'standing', at: START });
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
		expect(told[1]).toEqual({ kind: 'standing', at: { x: player.x, z: player.z } });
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

	it('tells stopping once let go, with where the player comes to rest', () => {
		const { crowd, told, run, player } = setUp();
		crowd.steer(0, 0, 1);
		run(1);
		crowd.steer(0, 0, 0);
		run(DT);
		const stop = told.at(-1);
		expect(stop?.kind).toBe('standing');
		run(2);
		expect(player.steer).toBeNull();
		// Where they did come to rest, near enough that it isn't told again.
		expect(told.at(-1)).toBe(stop);
		expect(Math.hypot((stop?.at.x ?? 0) - player.x, (stop?.at.z ?? 0) - player.z)).toBeLessThan(
			0.1,
		);
	});

	it('tells sitting at a seat, with the table and the seat, and standing up', () => {
		const { crowd, told, run, player } = setUp();
		const table = tableOf('trivia');
		const seat = table.seats[2];
		if (!seat) throw new Error('no seat');
		crowd.sit(0, seat);
		run(DT);
		expect(told).toHaveLength(1);
		expect(told[0]).toMatchObject({ kind: 'sitting', seat: { table: 'trivia', seat: 2 } });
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
