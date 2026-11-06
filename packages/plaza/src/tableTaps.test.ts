import { PerspectiveCamera, Ray, Raycaster, Vector2, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { overviewShot } from './overview';
import { applyShot, cameraPosition } from './shot';
import { TABLES, tableOf } from './tables';
import { pickBoxes, pickTable } from './tableTaps';

const boxes = pickBoxes(TABLES);

/** The ray from the overview's camera to (x, y, z). */
function rayAt(x: number, y: number, z: number): Ray {
	const from = cameraPosition(overviewShot(1.6));
	const origin = new Vector3(from.x, from.y, from.z);
	return new Ray(origin, new Vector3(x, y, z).sub(origin).normalize());
}

describe('pickTable', () => {
	it.each(TABLES)('picks $id where its table stands', ({ id, at }) => {
		expect(pickTable(rayAt(at.x, 0.45, at.z), boxes)).toBe(id);
	});

	it('picks nothing on the open ground', () => {
		expect(pickTable(rayAt(-1.6, 0, 3.5), boxes)).toBeNull();
	});

	it('picks the nearer of two tables in a line', () => {
		// Looking along the z axis from in front of Twenty-one's table, at Trivia's podium behind it.
		const front = tableOf('twentyOne').at;
		const back = tableOf('trivia').at;
		const origin = new Vector3(front.x, 0.4, front.z + 5);
		const ray = new Ray(origin, new Vector3(back.x, 0.4, back.z).sub(origin).normalize());
		expect(pickTable(ray, boxes)).toBe('twentyOne');
	});

	it("picks through the camera's shifted projection, as a tap on the canvas does", () => {
		const camera = new PerspectiveCamera();
		const shot = { ...overviewShot(1.6), shift: [0.2, -0.1] as const };
		applyShot(camera, shot, 1.6);
		const impostor = new Vector3(tableOf('impostor').at.x, 0.45, tableOf('impostor').at.z);
		const onCanvas = impostor.clone().project(camera);
		const raycaster = new Raycaster();
		raycaster.setFromCamera(new Vector2(onCanvas.x, onCanvas.y), camera);
		expect(pickTable(raycaster.ray, boxes)).toBe('impostor');
	});
});
