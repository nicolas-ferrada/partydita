// Each footprint on the walkable ground against what its prop draws: neither a body, walking past
// it as near as the clearance lets it, nor the ball, rolling against it, goes into what's drawn.
import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { BODY_PROFILE, SCALE } from '../avatars/body';
import { awayFrom, BALL } from '../ball/roll';
import { createMaterials } from '../kit/materials';
import { placed } from '../kit/shapes';
import { createSharedTextures } from '../kit/sharedTextures';
import { PROPS } from '../layout';
import { createOutline } from '../outline';
import { buildFountain } from '../props/fountain';
import { createRetess } from '../retess';
import type { SceneKit } from '../sceneKit';
import { buildProp } from '../world';
import type { Obstacle } from './grid';
import { BASIN, CLEARANCE, footprint } from './walkable';

/**
 * Takes any drawing call or setting and draws nothing: the fountain draws its ripples on a 2D
 * canvas when built, and the tests run without a DOM.
 */
const anything: unknown = new Proxy(() => anything, {
	get: () => anything,
	apply: () => anything,
	set: () => true,
});
const fakeDocument = {
	createElement: () => ({ width: 0, height: 0, getContext: () => anything }),
};

const kit = (): SceneKit => ({
	materials: createMaterials(),
	textures: createSharedTextures(),
	outline: createOutline(),
	retess: createRetess(),
	onFrame: () => {},
	reducedMotion: true,
});

/** A body's radius `y` metres over its feet, as its outline gives it: none under or over it. */
function bodyRadius(y: number): number {
	const h = y / SCALE;
	let below: readonly [number, number] | undefined;
	for (const point of BODY_PROFILE) {
		const [r, high] = point;
		if (high >= h) {
			if (!below) return 0;
			const [r0, low] = below;
			return (r0 + ((r - r0) * (h - low)) / (high - low)) * SCALE;
		}
		below = point;
	}
	return 0;
}

/** The ball's radius `y` metres over the ground it rolls on: none under or over it. */
const ballRadius = (y: number): number =>
	Math.sqrt(Math.max(0, BALL.radius ** 2 - (y - BALL.radius) ** 2));

/** How finely each face is sampled: so many steps along each of its sides. */
const STEPS = 8;

/** Points all over every face `object` draws, in the plaza's metres. */
function surface(object: THREE.Object3D): THREE.Vector3[] {
	object.updateMatrixWorld(true);
	const points: THREE.Vector3[] = [];
	const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
	object.traverse((mesh) => {
		if (!(mesh instanceof THREE.Mesh)) return;
		const geometry = mesh.geometry as THREE.BufferGeometry;
		const position = geometry.getAttribute('position');
		const index = geometry.getIndex();
		const count = index ? index.count : position.count;
		for (let t = 0; t + 2 < count; t += 3) {
			corners.forEach((corner, k) =>
				corner
					.fromBufferAttribute(position, index ? index.getX(t + k) : t + k)
					.applyMatrix4(mesh.matrixWorld),
			);
			const [a, b, c] = corners;
			for (let i = 0; i <= STEPS; i++)
				for (let j = 0; j <= STEPS - i; j++) {
					const point = new THREE.Vector3()
						.addScaledVector(a, i / STEPS)
						.addScaledVector(b, j / STEPS)
						.addScaledVector(c, (STEPS - i - j) / STEPS);
					points.push(point);
				}
		}
	});
	return points;
}

/**
 * How far at most a round thing, `radius(y)` wide at each height `y`, would go into what's drawn at
 * `points`, its middle anywhere `keep` from `ground` or further: none, or less, where it never
 * touches it.
 */
function overlap(
	ground: Obstacle,
	keep: number,
	radius: (y: number) => number,
	points: readonly THREE.Vector3[],
): number {
	const away = { distance: 0, nx: 0, nz: 0 };
	let most = -Infinity;
	for (const point of points) {
		const r = radius(point.y);
		if (r <= 0) continue;
		awayFrom(ground, point.x, point.z, away);
		most = Math.max(most, away.distance + r - keep);
	}
	return most;
}

describe("the walkable ground's footprints", () => {
	beforeAll(() => {
		vi.stubGlobal('document', fakeDocument);
	});
	afterAll(() => {
		vi.unstubAllGlobals();
	});

	const drawn: readonly (readonly [string, Obstacle, (kit: SceneKit) => THREE.Object3D])[] = [
		[
			'the fountain',
			BASIN,
			(kit) => {
				const plaza = new THREE.Group();
				buildFountain(kit, plaza);
				return plaza;
			},
		],
		...PROPS.map(
			(prop) =>
				[
					`the ${prop.kind} at ${prop.at.x}, ${prop.at.z}`,
					footprint(prop),
					(kit: SceneKit) => {
						const plaza = new THREE.Group();
						placed(plaza, buildProp(kit, prop), prop.at.x, prop.at.z);
						return plaza;
					},
				] as const,
		),
	];

	for (const [name, ground, build] of drawn) {
		it(`keeps a body walking past ${name}, and the ball rolling into it, out of what it draws`, () => {
			const points = surface(build(kit()));
			expect(points.length).toBeGreaterThan(0);
			expect(overlap(ground, CLEARANCE, bodyRadius, points)).toBeLessThanOrEqual(0);
			expect(overlap(ground, BALL.radius, ballRadius, points)).toBeLessThanOrEqual(0);
		});
	}
});
