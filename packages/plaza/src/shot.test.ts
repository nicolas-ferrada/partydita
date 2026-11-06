import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { applyShot, cameraPosition, fit, mixShots, shotFrom, type Shot } from './shot';

const tanHalf = (degrees: number): number => Math.tan((degrees * Math.PI) / 360);

/** How wide the shot sees at its target, as the tangent of half its horizontal field times its distance. */
const widthAtTarget = (shot: Shot, aspect: number): number =>
	tanHalf(shot.fov) * aspect * shot.dist;

const ref: Shot = shotFrom({ x: -2.6, y: 6.8, z: 9.2 }, { x: -1, y: 0.8, z: -4 }, 44);

describe('shotFrom and cameraPosition', () => {
	it('round-trip: the shot puts the camera back where it was', () => {
		const p = cameraPosition(ref);
		expect(p.x).toBeCloseTo(-2.6);
		expect(p.y).toBeCloseTo(6.8);
		expect(p.z).toBeCloseTo(9.2);
	});

	it('measures the distance and the elevation from the target', () => {
		const shot = shotFrom({ x: 3, y: 4, z: 0 }, { x: 0, y: 0, z: 0 }, 30);
		expect(shot.dist).toBeCloseTo(5);
		expect(shot.az).toBeCloseTo(0);
		expect(shot.el).toBeCloseTo((Math.asin(0.8) * 180) / Math.PI);
		expect(shot.shift).toEqual([0, 0]);
	});
});

describe('fit', () => {
	it('keeps the shot as framed on its own screen shape and on wider ones', () => {
		expect(fit(ref, 1.6, 1.6, 70)).toBe(ref);
		expect(fit(ref, 1.6, 2.4, 70)).toBe(ref);
	});

	it('opens the field of view on a narrower screen, keeping the same width in view', () => {
		const shot = fit(ref, 1.6, 1.2, 70);
		expect(shot.fov).toBeGreaterThan(ref.fov);
		expect(shot.fov).toBeLessThan(70);
		expect(shot.dist).toBeCloseTo(ref.dist);
		expect(widthAtTarget(shot, 1.2)).toBeCloseTo(widthAtTarget(ref, 1.6));
	});

	it('steps back once the field of view is at its widest, still keeping the width', () => {
		const phone = 390 / 844;
		const shot = fit(ref, 1.6, phone, 70);
		expect(shot.fov).toBe(70);
		expect(shot.dist).toBeGreaterThan(ref.dist);
		expect(widthAtTarget(shot, phone)).toBeCloseTo(widthAtTarget(ref, 1.6));
	});

	it('keeps where the shot looks from and at', () => {
		const shot = fit(ref, 1.6, 0.5, 70);
		expect(shot.az).toBe(ref.az);
		expect(shot.el).toBe(ref.el);
		expect(shot.target).toEqual(ref.target);
	});
});

describe('mixShots', () => {
	const close: Shot = {
		az: 20,
		el: 16,
		dist: 8.4,
		fov: 11.6,
		target: { x: -6, y: 0.8, z: -3 },
		shift: [0, -0.3],
	};

	it('is the first shot at 0 and the second at 1', () => {
		expect(mixShots(ref, close, 0)).toEqual(ref);
		const end = mixShots(ref, close, 1);
		expect(end.az).toBeCloseTo(close.az);
		expect(end.dist).toBeCloseTo(close.dist);
		expect(end.target.x).toBeCloseTo(close.target.x);
		expect(end.shift[1]).toBeCloseTo(close.shift[1]);
	});

	it('goes half way at a half', () => {
		const half = mixShots(ref, close, 0.5);
		expect(half.el).toBeCloseTo((ref.el + close.el) / 2);
		expect(half.fov).toBeCloseTo((ref.fov + close.fov) / 2);
		expect(half.target.z).toBeCloseTo((ref.target.z + close.target.z) / 2);
	});

	it('turns the short way around', () => {
		const from = { ...close, az: 170 };
		const to = { ...close, az: -170 };
		expect(mixShots(from, to, 0.5).az).toBeCloseTo(180);
		expect(mixShots(to, from, 0.5).az).toBeCloseTo(-180);
		expect(mixShots({ ...close, az: 10 }, { ...close, az: 350 }, 0.5).az).toBeCloseTo(0);
	});
});

describe('applyShot', () => {
	it('puts the camera where the shot says, looking at its target', () => {
		const camera = new PerspectiveCamera();
		applyShot(camera, ref, 1.6);
		expect(camera.position.x).toBeCloseTo(-2.6);
		expect(camera.fov).toBe(44);
		expect(camera.aspect).toBe(1.6);
		const ahead = camera.getWorldDirection(new Vector3());
		const toTarget = new Vector3(-1, 0.8, -4).sub(camera.position).normalize();
		expect(ahead.dot(toTarget)).toBeCloseTo(1);
	});

	it("moves the image's center by the shot's shift", () => {
		const camera = new PerspectiveCamera();
		applyShot(camera, { ...ref, shift: [0.1, -0.3] }, 1.6);
		expect(camera.projectionMatrix.elements[8]).toBeCloseTo(-0.1);
		expect(camera.projectionMatrix.elements[9]).toBeCloseTo(0.3);
	});
});
