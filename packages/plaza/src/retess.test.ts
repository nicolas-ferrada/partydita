import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createRetess, sides } from './retess';

describe('sides', () => {
	it('gives a triangle to a circle of a pixel or less', () => {
		expect(sides(0.2)).toBe(3);
		expect(sides(1)).toBe(3);
	});

	it('gives a circle the sides that keep it within half a pixel of round', () => {
		expect(sides(10)).toBe(10);
		expect(sides(100)).toBe(32);
	});
});

describe('createRetess', () => {
	it('rebuilds a small sphere with fewer sides', () => {
		const bulb = new THREE.SphereGeometry(0.04, 10, 8);
		const out = createRetess().geometry(bulb);
		expect(out).toBeInstanceOf(THREE.SphereGeometry);
		const { widthSegments, heightSegments } = (out as THREE.SphereGeometry).parameters;
		expect(widthSegments).toBeLessThan(10);
		expect(heightSegments).toBeLessThan(8);
		expect(widthSegments).toBeGreaterThanOrEqual(4);
	});

	it('never adds sides to a geometry that has fewer than it needs', () => {
		const coarse = new THREE.CylinderGeometry(1, 1, 1, 6);
		expect(createRetess().geometry(coarse)).toBe(coarse);
	});

	it('leaves alone a geometry moved after it was built', () => {
		const moved = new THREE.SphereGeometry(0.04, 10, 8).translate(0, 1, 0);
		expect(createRetess().geometry(moved)).toBe(moved);
	});

	it('leaves alone a geometry it does not rebuild', () => {
		const box = new THREE.BoxGeometry(1, 1, 1);
		expect(createRetess().geometry(box)).toBe(box);
	});

	it('gives the same rebuilt geometry for the same geometry at the same size', () => {
		const retess = createRetess();
		const bulb = new THREE.SphereGeometry(0.04, 10, 8);
		expect(retess.geometry(bulb, 1)).toBe(retess.geometry(bulb, 1.01));
	});

	it('keeps more sides on a close prop than on a far one', () => {
		const retess = createRetess();
		const rim = new THREE.CylinderGeometry(1.32, 1.32, 0.12, 48);
		const near = retess.geometry(rim, 0.1, false) as THREE.CylinderGeometry;
		const far = retess.geometry(rim, 0.1, true) as THREE.CylinderGeometry;
		expect(near.parameters.radialSegments).toBeGreaterThan(far.parameters.radialSegments);
	});
});
