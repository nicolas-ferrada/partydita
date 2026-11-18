import { describe, expect, it } from 'vitest';
import { BALL_SPOT, FOUNTAIN } from '../layout';
import type { Obstacle } from '../nav/grid';
import { BOUNDS } from '../nav/walkable';
import {
	AT_SPOT,
	awayFrom,
	BALL,
	hopAt,
	PLAZA,
	plazaWith,
	rollFrom,
	STEP,
	type Solid,
} from './roll';

/** Open ground, far bigger than any roll, with nothing on it. */
const OPEN: Solid = { bounds: { x0: -100, x1: 100, z0: -100, z1: 100 }, obstacles: [] };

const where = (roll: ReturnType<typeof rollFrom>, t: number) => {
	const out = { x: 0, z: 0 };
	roll.at(t, out);
	return out;
};

const away = (o: Obstacle, x: number, z: number) => {
	const out = { distance: 0, nx: 0, nz: 0 };
	awayFrom(o, x, z, out);
	return out;
};

describe('rollFrom', () => {
	it('leaves a ball kicked with no power where it was', () => {
		const roll = rollFrom({ at: { x: 1, z: 2 }, heading: 30, power: 0 }, OPEN);
		expect(roll.rolls).toBe(0);
		expect(roll.rest).toEqual({ x: 1, z: 2 });
		expect(where(roll, 5)).toEqual({ x: 1, z: 2 });
	});

	it('rolls the same kick the same way every time', () => {
		const kick = { at: { x: 2.6, z: 4 }, heading: 217, power: 1 };
		const a = rollFrom(kick);
		const b = rollFrom(kick);
		expect(b.rest).toEqual(a.rest);
		expect(b.rolls).toBe(a.rolls);
		for (let t = 0; t < a.rolls; t += 0.37) expect(where(b, t)).toEqual(where(a, t));
	});

	it('rolls straight the way it was kicked, slowing until it rests', () => {
		const roll = rollFrom({ at: { x: 0, z: 0 }, heading: 0, power: 1 }, OPEN);
		// From 9 m/s, slowing by 1.4 m/s² and 0.45 of its speed each second.
		expect(roll.rolls).toBeGreaterThan(2.9);
		expect(roll.rolls).toBeLessThan(3.1);
		expect(roll.rest.x).toBeGreaterThan(10);
		expect(roll.rest.x).toBeLessThan(11);
		expect(roll.rest.z).toBeCloseTo(0, 9);
		let last = 0;
		let gained = Number.POSITIVE_INFINITY;
		for (let t = STEP; t <= roll.rolls; t += STEP) {
			const { x } = where(roll, t);
			// Slower each step.
			expect(x - last).toBeLessThanOrEqual(gained + 1e-9);
			gained = x - last;
			last = x;
		}
	});

	it('rolls further the harder it was kicked, the way it was kicked', () => {
		const nudge = rollFrom({ at: { x: 0, z: 0 }, heading: 90, power: 0.45 }, OPEN);
		const shot = rollFrom({ at: { x: 0, z: 0 }, heading: 90, power: 0.85 }, OPEN);
		expect(nudge.rest.x).toBeCloseTo(0, 9);
		expect(nudge.rest.z).toBeGreaterThan(2.5);
		expect(nudge.rest.z).toBeLessThan(4);
		expect(shot.rest.z).toBeGreaterThan(nudge.rest.z * 2);
	});

	it('bounces off the edge of where it rolls, coming back slower', () => {
		const roll = rollFrom(
			{ at: { x: 0, z: 0 }, heading: 0, power: 1 },
			{ bounds: { x0: -100, x1: 3, z0: -100, z1: 100 }, obstacles: [] },
		);
		const furthest = Math.max(...Array.from({ length: 400 }, (_, i) => where(roll, i * STEP).x));
		expect(furthest).toBeCloseTo(3 - BALL.radius, 9);
		expect(roll.rest.x).toBeLessThan(3 - BALL.radius);
		// Back past where it was kicked from, but not as far as it would have gone on.
		expect(roll.rest.x).toBeLessThan(0);
		expect(roll.rest.x).toBeGreaterThan(-8);
	});

	it('bounces off what stands in its way rather than going through it', () => {
		const post: Obstacle = { kind: 'circle', x: 3, z: 0, r: 0.3 };
		const roll = rollFrom(
			{ at: { x: 0, z: 0 }, heading: 0, power: 0.8 },
			{ ...OPEN, obstacles: [post] },
		);
		for (let t = 0; t <= roll.rolls; t += STEP) {
			expect(where(roll, t).x).toBeLessThanOrEqual(3 - 0.3 - BALL.radius + 1e-9);
		}
		expect(roll.rest.x).toBeLessThan(2);
	});

	it('bounces off the fountain’s rim, as walking keeps off its basin', () => {
		const out = { distance: 0, nx: 0, nz: 0 };
		const basin = PLAZA.obstacles.find(
			(o) => o.kind === 'circle' && o.x === FOUNTAIN.x && o.z === FOUNTAIN.z,
		);
		if (basin?.kind !== 'circle') throw new Error('No fountain among what the ball bounces off');
		// Straight at it, from the open paving between it and the table.
		const roll = rollFrom({ at: { x: 3, z: FOUNTAIN.z }, heading: 0, power: 0.8 });
		const rim = FOUNTAIN.x - basin.r - BALL.radius;
		let furthest = Number.NEGATIVE_INFINITY;
		for (let t = 0; t <= roll.rolls; t += STEP) {
			const { x, z } = where(roll, t);
			awayFrom(basin, x, z, out);
			expect(out.distance).toBeGreaterThan(BALL.radius - 1e-9);
			furthest = Math.max(furthest, x);
		}
		expect(furthest).toBeCloseTo(rim, 9);
		// Back toward the table, slower than it came.
		expect(roll.rest.x).toBeLessThan(rim);
	});

	it('starts out of whatever it was kicked from within', () => {
		const post: Obstacle = { kind: 'circle', x: 0, z: 0, r: 1 };
		const roll = rollFrom(
			{ at: { x: 0.5, z: 0 }, heading: 90, power: 0 },
			{ ...OPEN, obstacles: [post] },
		);
		expect(roll.rest.x).toBeCloseTo(1 + BALL.radius, 9);
		expect(roll.rest.z).toBeCloseTo(0, 9);
	});

	it('stays on the plaza and out of everything on it, however it is kicked', () => {
		const out = { distance: 0, nx: 0, nz: 0 };
		const r = BALL.radius;
		for (const from of [BALL_SPOT, { x: -1.4, z: 1.3 }, { x: 6.9, z: 5.2 }, { x: -9.5, z: 9.3 }]) {
			for (let heading = 0; heading < 360; heading += 15) {
				const roll = rollFrom({ at: from, heading, power: 1 });
				for (let t = STEP; t <= roll.rolls + STEP; t += STEP * 3) {
					const { x, z } = where(roll, t);
					expect(x).toBeGreaterThanOrEqual(BOUNDS.x0 + r - 1e-9);
					expect(x).toBeLessThanOrEqual(BOUNDS.x1 - r + 1e-9);
					expect(z).toBeGreaterThanOrEqual(BOUNDS.z0 + r - 1e-9);
					expect(z).toBeLessThanOrEqual(BOUNDS.z1 - r + 1e-9);
					// Within a centimetre: two obstacles side by side may each push it into the other.
					for (const o of PLAZA.obstacles) {
						awayFrom(o, x, z, out);
						expect(out.distance).toBeGreaterThan(r - 0.01);
					}
				}
			}
		}
	});

	it('rolls each kick the way it always has: whoever it hits doesn’t change its way', () => {
		// Each kick, with how long it rolled, where it rested and where it was half a second in, and
		// the sums of where it was at each of its steps, as the ball rolled before it hit anyone.
		const before = [
			{
				kick: { at: BALL_SPOT, heading: 0, power: 1 },
				rolls: 2.875,
				rest: { x: 7.894865045126154, z: 7.514527996910788 },
				half: { x: 3.25581263937771, z: 4.7 },
				sums: { x: 2013.3490162589353, z: 2073.8987434135493 },
			},
			{
				kick: { at: { x: 2.6, z: 4 }, heading: 217, power: 1 },
				rolls: 2.425,
				rest: { x: -1.9200147998819133, z: 1.137078875851348 },
				half: { x: -0.4793888938962163, z: 1.679514027162943 },
				sums: { x: -425.9228935116849, z: 335.9181904324873 },
			},
			{
				kick: { at: { x: -1.4, z: -4 }, heading: 0, power: 0.6 },
				rolls: 1.9166666666666667,
				rest: { x: 2.7601649822834244, z: -4 },
				half: { x: 0.8472958548287381, z: -4 },
				sums: { x: 392.85319965669004, z: -924 },
			},
			{
				kick: { at: { x: 3, z: 0 }, heading: 180, power: 0.85 },
				rolls: 2.183333333333333,
				rest: { x: 3.859211176063025, z: -3.2237654610104927 },
				half: { x: 2.4140786475276017, z: -1.0684459839557423 },
				sums: { x: 822.2490168025402, z: -538.7765560431429 },
			},
			{
				kick: { at: { x: -9.5, z: 9.3 }, heading: 45, power: 0.45 },
				rolls: 1.6166666666666667,
				rest: { x: -7.457003836477256, z: 8.398842486597516 },
				half: { x: -8.355673575692233, z: 8.9380443301265 },
				sums: { x: -1579.1152064702542, z: 1711.1966302872834 },
			},
		];
		for (const { kick, rolls, rest, half, sums } of before) {
			const roll = rollFrom(kick);
			expect(roll.rolls).toBeCloseTo(rolls, 12);
			expect(roll.steps * STEP).toBeCloseTo(rolls, 12);
			expect(roll.rest.x).toBeCloseTo(rest.x, 12);
			expect(roll.rest.z).toBeCloseTo(rest.z, 12);
			expect(where(roll, 0.5).x).toBeCloseTo(half.x, 12);
			expect(where(roll, 0.5).z).toBeCloseTo(half.z, 12);
			const out = { x: 0, z: 0 };
			let x = 0;
			let z = 0;
			for (let n = 0; n <= roll.steps; n++) {
				roll.stepAt(n, out);
				// Each step where the roll between them says it is.
				const between = where(roll, n * STEP);
				expect(out.x).toBeCloseTo(between.x, 12);
				expect(out.z).toBeCloseTo(between.z, 12);
				x += out.x;
				z += out.z;
			}
			expect(x).toBeCloseTo(sums.x, 9);
			expect(z).toBeCloseTo(sums.z, 9);
		}
	});

	it('says where it is at each step, before the kick and once it rests', () => {
		const roll = rollFrom({ at: { x: 0, z: 0 }, heading: 0, power: 0.5 }, OPEN);
		const out = { x: 0, z: 0 };
		roll.stepAt(-3, out);
		expect(out).toEqual({ x: 0, z: 0 });
		roll.stepAt(roll.steps + 40, out);
		expect(out).toEqual(roll.rest);
		roll.stepAt(10.7, out);
		expect(out.x).toBeCloseTo(where(roll, STEP * 10).x, 12);
		expect(out.z).toBe(0);
	});

	it('says where it is between its steps, before the kick and once it rests', () => {
		const roll = rollFrom({ at: { x: 0, z: 0 }, heading: 0, power: 0.5 }, OPEN);
		const a = where(roll, STEP * 10);
		const b = where(roll, STEP * 11);
		const between = where(roll, STEP * 10.5);
		expect(between.x).toBeCloseTo((a.x + b.x) / 2, 9);
		expect(where(roll, -1)).toEqual({ x: 0, z: 0 });
		expect(where(roll, roll.rolls + 60)).toEqual(roll.rest);
	});
});

describe('plazaWith', () => {
	it('is the plaza alone with nothing more on it', () => {
		expect(plazaWith([])).toBe(PLAZA);
	});

	it('bounces the ball off what more stands on it, as a season’s tree, taken apart', () => {
		// On the open paving before the table.
		const tree: Obstacle = { kind: 'circle', x: 0, z: 6.5, r: 0.6 };
		const solid = plazaWith([{ kind: 'union', parts: [tree] }]);
		expect(solid.bounds).toBe(PLAZA.bounds);
		expect(solid.obstacles).toEqual([...PLAZA.obstacles, tree]);
		const kick = { at: { x: -3, z: 6.5 }, heading: 0, power: 0.6 };
		expect(rollFrom(kick).rest.x).toBeGreaterThan(0);
		expect(rollFrom(kick, solid).rest.x).toBeLessThan(-0.6 - BALL.radius);
	});
});

describe('AT_SPOT', () => {
	it('rests at the ball’s spot', () => {
		expect(AT_SPOT.rolls).toBe(0);
		expect(AT_SPOT.rest).toEqual(BALL_SPOT);
	});
});

describe('awayFrom', () => {
	it('measures from a circle, out from its middle', () => {
		expect(away({ kind: 'circle', x: 1, z: 1, r: 1 }, 4, 5)).toEqual({
			distance: 4,
			nx: 0.6,
			nz: 0.8,
		});
		expect(away({ kind: 'circle', x: 0, z: 0, r: 1 }, 0.5, 0).distance).toBe(-0.5);
	});

	it('measures from a rectangle: a side, a corner and from within', () => {
		const rect: Obstacle = { kind: 'rect', x: 0, z: 0, hx: 2, hz: 1 };
		expect(away(rect, 0, -3)).toEqual({ distance: 2, nx: 0, nz: -1 });
		expect(away(rect, 5, 5)).toEqual({ distance: 5, nx: 0.6, nz: 0.8 });
		expect(away(rect, 1.5, 0.2)).toEqual({ distance: -0.5, nx: 1, nz: 0 });
	});

	it('measures from a curved band: across it, from inside its curve, and past its ends', () => {
		// The half circle 2 round the middle, toward -z, 0.5 to each side of its line.
		const arc: Obstacle = { kind: 'arc', x: 0, z: 0, r: 2, half: 0.5, middle: 270, sweep: 90 };
		const outside = away(arc, 0, -4);
		expect(outside.distance).toBeCloseTo(1.5, 9);
		expect(outside.nz).toBeCloseTo(-1, 9);
		const inside = away(arc, 0, -0.5);
		expect(inside.distance).toBeCloseTo(1, 9);
		expect(inside.nz).toBeCloseTo(1, 9);
		// Past its end at +x, toward +z: from that end, (2, 0).
		const past = away(arc, 2, 3);
		expect(past.distance).toBeCloseTo(2.5, 9);
		expect(past.nx).toBeCloseTo(0, 9);
		expect(past.nz).toBeCloseTo(1, 9);
		const otherEnd = away(arc, -2, 1);
		expect(otherEnd.distance).toBeCloseTo(0.5, 9);
	});

	it('measures from a union by its nearest part', () => {
		const union: Obstacle = {
			kind: 'union',
			parts: [
				{ kind: 'circle', x: 0, z: 0, r: 1 },
				{ kind: 'circle', x: 10, z: 0, r: 1 },
			],
		};
		expect(away(union, 8, 0)).toEqual({ distance: 1, nx: -1, nz: 0 });
	});
});

describe('hopAt', () => {
	it('hops a kick up and back down, lower each bounce, until it stays down', () => {
		expect(hopAt(1, 0)).toBe(0);
		// Up at 2.4 m/s: about 29 cm at its top, after about a quarter of a second.
		expect(hopAt(1, 2.4 / 9.8)).toBeCloseTo(2.4 ** 2 / (2 * 9.8), 9);
		const first = (2 * 2.4) / 9.8;
		expect(hopAt(1, first)).toBeCloseTo(0, 9);
		const second = hopAt(1, first + (2.4 * 0.45) / 9.8);
		expect(second).toBeGreaterThan(0);
		expect(second).toBeLessThan(0.3 * 0.45);
		expect(hopAt(1, 5)).toBe(0);
	});

	it('doesn’t hop a kick with no power, nor a nudge for long', () => {
		expect(hopAt(0, 0.1)).toBe(0);
		expect(hopAt(0.1, 0.05)).toBe(0);
		expect(hopAt(0.45, 0.1)).toBeGreaterThan(0);
	});
});
