import { Box3, Matrix4, PerspectiveCamera, Ray, Raycaster, Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { followShot } from './camera/frame';
import { ON_TABLE, onTable, TABLE } from './layout';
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

/**
 * Where the plaza view's camera looks from: at rest, and following the player near the table on a
 * PC and on a phone in portrait.
 */
const PLAZA_VIEWS: readonly (readonly [string, Shot])[] = [
	['at rest', OVERVIEW],
	['on a PC, the player before the table', followShot({ x: TABLE.centre.x, z: 1.5 }, 1.6)],
	['on a phone, the player before the table', followShot({ x: TABLE.centre.x, z: 1.5 }, 390 / 844)],
	['on a phone, the player by its left end', followShot({ x: -6.5, z: 2.5 }, 390 / 844)],
	['on a phone, the player by its right end', followShot({ x: 3.5, z: 2.5 }, 390 / 844)],
];

/**
 * How far past the first ground the camera sees beside the table a tap lands, in metres: a few
 * pixels, past the table's ink line.
 */
const STEP = 0.2;

/** Every few degrees along the table, from end to end. */
const ALONG = Array.from({ length: 15 }, (_, i) => -TABLE.sweep + (i * 2 * TABLE.sweep) / 14);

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

/**
 * The first ground the camera at `eye` sees past the table's far edge at `edge`, away from it, and
 * how far past the edge that is: past the table's top, and anything standing on it before it.
 */
function firstSeenPast(eye: Point, edge: Point): { readonly ground: Point; readonly past: number } {
	const run = Math.hypot(edge.x - eye.x, edge.z - eye.z);
	const away = { x: (edge.x - eye.x) / run, z: (edge.z - eye.z) / run };
	for (let past = 0; ; past += 0.01) {
		const ground = { x: edge.x + away.x * past, y: 0, z: edge.z + away.z * past };
		if (!hidden(eye, ground)) return { ground, past };
	}
}

describe('pickTable', () => {
	it.each(PLAZA_VIEWS)(
		'picks the table on its top, end to end, from the plaza view %s',
		(_, view) => {
			for (const round of ALONG)
				for (const out of [-0.35, 0, 0.35]) {
					const { x, z } = onTable({ round, out });
					expect(pickTable(rayFrom(view, x, TABLE.top, z), boxes), `${round}°, ${out} m`).toBe(
						TABLE_ID,
					);
				}
		},
	);

	it('picks the table on what stands on it', () => {
		for (const on of [ON_TABLE.mask, ON_TABLE.buzzer, ...ON_TABLE.chips]) {
			const { x, z } = onTable(on);
			expect(pickTable(rayAt(x, TABLE.top + 0.15, z), boxes)).toBe(TABLE_ID);
		}
	});

	it.each(PLAZA_VIEWS)(
		'leaves the ground just behind the table to the ground, as the plaza view %s sees it',
		(_, view) => {
			const eye = cameraPosition(view);
			// Its ends' round sides are beside it, below.
			for (const round of ALONG.slice(1, -1)) {
				const far = onTable({ round, out: TABLE.half });
				const { ground, past } = firstSeenPast(eye, { ...far, y: 0 });
				// Just behind: the table and what's on it, the buzzer the tallest, hide a little ground.
				expect(past, `${round}°`).toBeLessThan(1.25);
				const step = { x: (ground.x - far.x) / (past || 1), z: (ground.z - far.z) / (past || 1) };
				const tap = { x: ground.x + step.x * STEP, z: ground.z + step.z * STEP };
				expect(pickTable(rayFrom(view, tap.x, 0, tap.z), boxes), `${round}°`).toBeNull();
			}
		},
	);

	it.each(PLAZA_VIEWS)(
		'leaves the ground just beside its ends to the ground, as the plaza view %s sees it',
		(_, view) => {
			const eye = cameraPosition(view);
			for (const side of [-1, 1]) {
				const end = onTable({ round: side * TABLE.sweep, out: 0 });
				const angle = ((TABLE.middle + side * TABLE.sweep) * Math.PI) / 180;
				// Along the curve, past its round end, and from there on until the camera sees it.
				const along = { x: -Math.sin(angle) * side, z: Math.cos(angle) * side };
				for (const out of [-0.3, 0, 0.3]) {
					const from = {
						x: end.x + along.x * TABLE.half + Math.cos(angle) * out,
						z: end.z + along.z * TABLE.half + Math.sin(angle) * out,
					};
					let past = 0;
					const at = (d: number) => ({ x: from.x + along.x * d, y: 0, z: from.z + along.z * d });
					while (hidden(eye, at(past))) past += 0.01;
					expect(past, `${side}, ${out}`).toBeLessThan(1);
					const tap = at(past + STEP);
					expect(pickTable(rayFrom(view, tap.x, 0, tap.z), boxes), `${side}, ${out}`).toBeNull();
				}
			}
		},
	);

	it('picks nothing on the open ground before the table', () => {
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
