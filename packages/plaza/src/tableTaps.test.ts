import { Box3, Matrix4, PerspectiveCamera, Ray, Raycaster, Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { followShot } from './camera/frame';
import { ON_TABLE, onArm, onTable, TABLE, TABLE_POT } from './layout';
import { OVERVIEW } from './overview';
import { applyShot, cameraPosition, type Point, type Shot } from './shot';
import { TABLES, tableOf } from './tables';
import { pickBoxes, pickTable, tableTarget } from './tableTaps';

const boxes = pickBoxes(TABLES);
const TABLE_ID = TABLES[0]?.id ?? 'games';

/** The ray from where `shot` looks from to (x, y, z). */
function rayFrom(shot: Shot, x: number, y: number, z: number): Ray {
	const from = cameraPosition(shot);
	const origin = new Vector3(from.x, from.y, from.z);
	return new Ray(origin, new Vector3(x, y, z).sub(origin).normalize());
}

/** The ray from the overview's camera to (x, y, z). */
const rayAt = (x: number, y: number, z: number): Ray => rayFrom(OVERVIEW, x, y, z);

/** Where the player stands before the table's open side, and beside each arm, a step out. */
const BEFORE = { x: TABLE.centre.x, z: TABLE.centre.z + TABLE.arm + 1.3 };
const beside = (side: -1 | 1) => ({
	x: TABLE.centre.x + side * (TABLE.radius + TABLE.half + 1.2),
	z: TABLE.centre.z + TABLE.arm,
});

/**
 * Where the plaza view's camera looks from: at rest, and following the player near the table on a
 * PC and on a phone in portrait.
 */
const PLAZA_VIEWS: readonly (readonly [string, Shot])[] = [
	['at rest', OVERVIEW],
	['on a PC, the player before the table', followShot(BEFORE, 1.6)],
	['on a phone, the player before the table', followShot(BEFORE, 390 / 844)],
	['on a phone, the player by its left arm', followShot(beside(-1), 390 / 844)],
	['on a phone, the player by its right arm', followShot(beside(1), 390 / 844)],
];

/**
 * How far past the first ground the camera sees beside the table a tap lands, in metres: a few
 * pixels, past the table's ink line.
 */
const STEP = 0.2;

/** Every few degrees along the table's curve, from end to end. */
const ALONG = Array.from({ length: 15 }, (_, i) => -TABLE.sweep + (i * 2 * TABLE.sweep) / 14);

/** Along each arm, from where it leaves the curve to its end. */
const ARMS = ([-1, 1] as const).flatMap((side) =>
	[0.05, TABLE.arm / 2, TABLE.arm - 0.05].map((along) => ({ side, along })),
);

/** Whether the ray from `eye` to `to` goes through anything that stands at the table, as drawn. */
function hidden(eye: Point, to: Point): boolean {
	const ray = new Ray(new Vector3(eye.x, eye.y, eye.z));
	ray.direction.set(to.x - eye.x, to.y - eye.y, to.z - eye.z);
	const length = ray.direction.length();
	ray.direction.normalize();
	const at = new Vector3();
	return tableOf(TABLE_ID).blockers.some(({ x, z, hx, hz, high, turn = 0 }) => {
		const local = ray
			.clone()
			.applyMatrix4(
				new Matrix4().makeRotationY(-turn).multiply(new Matrix4().makeTranslation(-x, 0, -z)),
			);
		const box = new Box3(new Vector3(-hx, 0, -hz), new Vector3(hx, high, hz));
		return local.intersectBox(box, at) !== null && at.distanceTo(local.origin) < length - 1e-6;
	});
}

/** A way across the ground. */
interface Way {
	readonly x: number;
	readonly z: number;
}

/**
 * The first ground the camera at `eye` sees past the table's edge at `edge`, going `way` from it,
 * away from the camera when left out, and how far past the edge that is: past the table's top, and
 * anything standing on it before it.
 */
function firstSeenPast(
	eye: Point,
	edge: Point,
	way?: Way,
): { readonly ground: Point; readonly past: number; readonly step: Way } {
	const run = Math.hypot(edge.x - eye.x, edge.z - eye.z);
	const step = way ?? { x: (edge.x - eye.x) / run, z: (edge.z - eye.z) / run };
	for (let past = 0; ; past += 0.01) {
		const ground = { x: edge.x + step.x * past, y: 0, z: edge.z + step.z * past };
		if (!hidden(eye, ground)) return { ground, past, step };
	}
}

/**
 * A tap STEP past the first ground the plaza view `view` sees past `edge`, going `way`: the table
 * it picks, if any, and how far past the edge that ground is.
 */
function tapPast(view: Shot, edge: Point, way?: Way) {
	const { ground, past, step } = firstSeenPast(cameraPosition(view), edge, way);
	const tap = { x: ground.x + step.x * STEP, z: ground.z + step.z * STEP };
	return { past, picked: pickTable(rayFrom(view, tap.x, 0, tap.z), boxes) };
}

describe('pickTable', () => {
	it.each(PLAZA_VIEWS)(
		'picks the table on its top, round its curve and along its arms, from the plaza view %s',
		(_, view) => {
			for (const round of ALONG)
				for (const out of [-0.35, 0, 0.35]) {
					const { x, z } = onTable({ round, out });
					expect(pickTable(rayFrom(view, x, TABLE.top, z), boxes), `${round}°, ${out} m`).toBe(
						TABLE_ID,
					);
				}
			for (const { side, along } of ARMS)
				for (const out of [-0.35, 0, 0.35]) {
					const { x, z } = onArm(side, along);
					expect(
						pickTable(rayFrom(view, x + out, TABLE.top, z), boxes),
						`arm ${side}, ${along} m, ${out} m`,
					).toBe(TABLE_ID);
				}
		},
	);

	it('picks the table on what stands on it', () => {
		for (const on of [ON_TABLE.wheel, ON_TABLE.buzzer, ON_TABLE.ten, ON_TABLE.chips]) {
			const { x, z } = onTable(on);
			expect(pickTable(rayAt(x, TABLE.top + 0.15, z), boxes)).toBe(TABLE_ID);
		}
		for (const { side, along, plant } of ON_TABLE.pots) {
			const { x, z } = onArm(side, along);
			const high = TABLE.top + TABLE_POT[plant] - 0.05;
			expect(pickTable(rayAt(x, high, z), boxes), plant).toBe(TABLE_ID);
		}
	});

	it.each(PLAZA_VIEWS)(
		'leaves the ground just behind the table to the ground, as the plaza view %s sees it',
		(_, view) => {
			// Out from the outside of its curve. Where it meets the arms, beside them.
			for (const round of ALONG.slice(1, -1)) {
				const far = onTable({ round, out: TABLE.half });
				const angle = ((TABLE.middle + round) * Math.PI) / 180;
				const way = { x: Math.cos(angle), z: Math.sin(angle) };
				const { past, picked } = tapPast(view, { ...far, y: 0 }, way);
				// Just behind: the table and what's on it, the buzzer the tallest, hide a little ground.
				expect(past, `${round}°`).toBeLessThan(1.6);
				expect(picked, `${round}°`).toBeNull();
			}
		},
	);

	it.each(PLAZA_VIEWS)(
		'leaves the ground just beside its arms and past their ends to the ground, as the plaza view %s sees it',
		(_, view) => {
			for (const { side, along } of ARMS) {
				// Out from an arm's outer side, and in from its inner one, across the table's hollow.
				const arm = onArm(side, along);
				for (const out of [1, -1]) {
					const edge = { x: arm.x + out * side * TABLE.half, y: 0, z: arm.z };
					const { past, picked } = tapPast(view, edge, { x: out * side, z: 0 });
					expect(past, `arm ${side}, ${along} m, ${out}`).toBeLessThan(1);
					expect(picked, `arm ${side}, ${along} m, ${out}`).toBeNull();
				}
			}
			// Past each arm's square end, toward the plaza's front.
			for (const side of [-1, 1] as const)
				for (const out of [-0.3, 0, 0.3]) {
					const end = onArm(side, TABLE.arm);
					const edge = { x: end.x + out, y: 0, z: end.z };
					const { past, picked } = tapPast(view, edge, { x: 0, z: 1 });
					expect(past, `end ${side}, ${out}`).toBeLessThan(1);
					expect(picked, `end ${side}, ${out}`).toBeNull();
				}
		},
	);

	it.each(PLAZA_VIEWS)(
		'leaves the ground within its curve to the ground, as the plaza view %s sees it',
		(_, view) => {
			// In from the inside of its curve, toward its middle.
			for (const round of ALONG) {
				const near = onTable({ round, out: -TABLE.half });
				const length = Math.hypot(near.x - TABLE.centre.x, near.z - TABLE.centre.z);
				const way = {
					x: (TABLE.centre.x - near.x) / length,
					z: (TABLE.centre.z - near.z) / length,
				};
				const { past, picked } = tapPast(view, { ...near, y: 0 }, way);
				expect(past, `${round}°`).toBeLessThan(1.25);
				expect(picked, `${round}°`).toBeNull();
			}
		},
	);

	it('picks nothing on the open ground before the table, nor in its hollow', () => {
		expect(pickTable(rayAt(TABLE.centre.x, 0, TABLE.centre.z), boxes)).toBeNull();
		expect(pickTable(rayAt(TABLE.centre.x, 0, 2.5), boxes)).toBeNull();
		expect(pickTable(rayAt(-8, 0, 4), boxes)).toBeNull();
	});

	it("picks through the camera's shifted projection, as a tap on the canvas does", () => {
		const camera = new PerspectiveCamera();
		const shot = { ...OVERVIEW, shift: [0.2, -0.1] as const };
		applyShot(camera, shot, 1.6);
		const { at } = tableOf(TABLE_ID);
		const top = new Vector3(at.x, TABLE.top, at.z);
		const onCanvas = top.clone().project(camera);
		const raycaster = new Raycaster();
		raycaster.setFromCamera(new Vector2(onCanvas.x, onCanvas.y), camera);
		expect(pickTable(raycaster.ray, boxes)).toBe(TABLE_ID);
	});
});

describe('tableTarget', () => {
	/** A raycaster whose ray runs from the overview's camera to (x, y, z). */
	const raycasterAt = (x: number, y: number, z: number): Raycaster => {
		const raycaster = new Raycaster();
		raycaster.ray.copy(rayAt(x, y, z));
		return raycaster;
	};

	it('takes a tap on the table, with the table it lands on', () => {
		const tapped: string[] = [];
		const target = tableTarget(boxes, (table) => tapped.push(table));
		const { at } = tableOf(TABLE_ID);
		expect(target(raycasterAt(at.x, TABLE.top, at.z))).toBe(true);
		expect(tapped).toEqual([TABLE_ID]);
	});

	it('leaves a tap on the open ground to the ground', () => {
		const tapped: string[] = [];
		const target = tableTarget(boxes, (table) => tapped.push(table));
		expect(target(raycasterAt(TABLE.centre.x, 0, 2.5))).toBe(false);
		expect(tapped).toEqual([]);
	});
});
