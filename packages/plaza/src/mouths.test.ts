import { Matrix4, PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import { bodyFrame } from './avatars/bodyFrame';
import { restPose, type Pose } from './avatars/pose';
import { mouthSpot } from './mouths';

const WIDTH = 400;
const HEIGHT = 800;

/** A camera `dist` metres in front of someone standing at the origin, at their mouth's height. */
function cameraAt(dist: number): PerspectiveCamera {
	const camera = new PerspectiveCamera(40, WIDTH / HEIGHT, 0.1, 100);
	camera.position.set(0, 0.4, dist);
	camera.lookAt(0, 0.4, 0);
	camera.updateMatrixWorld();
	return camera;
}

/** Their mouth as `camera` sees it, standing at the origin with `pose` over their rest pose. */
function spotOf(pose: Partial<Pose>, camera = cameraAt(3)) {
	return mouthSpot(
		'ana',
		bodyFrame({ ...restPose(), ...pose }, new Matrix4()),
		camera,
		WIDTH,
		HEIGHT,
	);
}

describe('mouthSpot', () => {
	it('shows the mouth of one who faces the camera in the middle of its picture, level', () => {
		const spot = spotOf({});
		expect(spot?.id).toBe('ana');
		expect(spot?.x).toBeCloseTo(WIDTH / 2, 0);
		expect(spot?.y).toBeCloseTo(HEIGHT / 2, -1);
		expect(spot?.turn).toBeCloseTo(0, 3);
		expect(spot?.facing).toBeGreaterThan(0.95);
	});

	it('says one who looks away faces away from the camera, and one side on, neither', () => {
		expect(spotOf({ facing: Math.PI })?.facing).toBeLessThan(-0.95);
		expect(Math.abs(spotOf({ facing: Math.PI / 2 })?.facing ?? 1)).toBeLessThan(0.2);
	});

	it('shows the mouth as wide face on however they look, and wider as the camera comes closer', () => {
		const ahead = spotOf({})?.width ?? 0;
		expect(ahead).toBeGreaterThan(0);
		const turned = spotOf({ facing: Math.PI / 3 })?.width ?? 0;
		expect(Math.abs(turned / ahead - 1)).toBeLessThan(0.1);
		expect(spotOf({}, cameraAt(1.5))?.width).toBeGreaterThan(ahead * 1.8);
	});

	it('turns its line with one who rolls to their side, from the corner that shows on the left', () => {
		const rolled = spotOf({ sway: 0.3 })?.turn ?? 0;
		expect(Math.abs(rolled)).toBeGreaterThan(0.2);
		expect(spotOf({ sway: 0.3, facing: Math.PI })?.turn).toBeCloseTo(-rolled, 1);
	});

	it('shows nothing of a mouth behind the camera', () => {
		const camera = cameraAt(3);
		camera.lookAt(0, 0.4, 10);
		camera.updateMatrixWorld();
		expect(spotOf({}, camera)).toBeNull();
	});
});
