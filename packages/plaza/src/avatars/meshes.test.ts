import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createMaterials } from '../kit/materials';
import { createOutline } from '../outline';
import { createRandom } from '../random';
import { MOUTHS, mouthOf, PLAYER, walkerDesigns, type Design } from './design';
import { createAvatarMeshes } from './meshes';
import { PARTS } from './parts';
import { restPose } from './pose';

const kit = () => ({ materials: createMaterials(), outline: createOutline() });
const crowd = (walkers: number): Design[] => [PLAYER, ...walkerDesigns(walkers, createRandom(5))];
const instanced = (group: THREE.Group): THREE.InstancedMesh[] =>
	group.children.filter((c): c is THREE.InstancedMesh => c instanceof THREE.InstancedMesh);

describe('createAvatarMeshes', () => {
	it('draws each part as one instanced mesh, and its hull, however many avatars wear it', () => {
		const some = createAvatarMeshes(kit(), crowd(30), 'far');
		const more = createAvatarMeshes(kit(), crowd(60), 'far');
		// Between them, the 30 wear every part: the 60 add instances, not meshes.
		const parts = PARTS.length;
		const hulls = PARTS.filter((p) => p.outline).length;
		expect(instanced(some.group)).toHaveLength(parts + hulls);
		expect(instanced(more.group)).toHaveLength(parts + hulls);
		const body = instanced(more.group)[0];
		expect(body?.count).toBe(61);
	});

	it('gives a part only to the avatars that wear it', () => {
		const designs = crowd(30);
		const meshes = createAvatarMeshes(kit(), designs, 'far');
		const bows = designs.filter((d) => d.accessory === 'bow').length;
		const counts = instanced(meshes.group).map((m) => m.count);
		expect(counts).toContain(bows);
		expect(counts).toContain(designs.length * 2);
	});

	it('shows each avatar the mouth of its mood', () => {
		const designs = crowd(12);
		const meshes = createAvatarMeshes(kit(), designs, 'far');
		const mouth = instanced(meshes.group).find(
			(m) => m.geometry.hasAttribute('iVariant') && !m.geometry.hasAttribute('iCol0'),
		);
		const picks = Array.from(mouth?.geometry.getAttribute('iVariant').array ?? []);
		expect(picks).toEqual(designs.map((d) => MOUTHS.indexOf(mouthOf(d.mood))));
	});

	it('places each avatar where its pose says', () => {
		const meshes = createAvatarMeshes(kit(), crowd(2), 'far');
		const poses = [restPose(), restPose(), restPose()];
		poses.forEach((p, i) => {
			p.x = i * 2;
			p.z = -i;
		});
		meshes.update(poses);
		const body = instanced(meshes.group)[0];
		const at = new THREE.Matrix4();
		const where = new THREE.Vector3();
		for (let i = 0; i < 3; i++) {
			body?.getMatrixAt(i, at);
			where.setFromMatrixPosition(at);
			expect(where.x).toBeCloseTo(i * 2);
			expect(where.z).toBeCloseTo(-i);
		}
	});

	it('swaps to the other set of parts with every instance where it was', () => {
		const meshes = createAvatarMeshes(kit(), crowd(30), 'far');
		const poses = crowd(30).map((_, i) => ({ ...restPose(), x: i * 0.3, facing: i }));
		meshes.update(poses);
		const [body, hull] = instanced(meshes.group);
		const before = Array.from(body?.instanceMatrix.array ?? []);
		const farVertices = body?.geometry.getAttribute('position').count ?? 0;
		meshes.setDetail('near');
		expect(meshes.detail).toBe('near');
		expect(Array.from(body?.instanceMatrix.array ?? [])).toEqual(before);
		expect(body?.geometry.getAttribute('position').count).toBeGreaterThan(farVertices);
		// The hull follows its part, and the colors come along.
		expect(hull?.geometry).toBe(body?.geometry);
		expect(body?.geometry.hasAttribute('iCol0')).toBe(true);
	});

	it('draws the first avatars only, each part and its hull, and all of them again', () => {
		const designs = crowd(30);
		const meshes = createAvatarMeshes(kit(), designs, 'far');
		const poses = designs.map((_, i) => ({ ...restPose(), x: i * 0.3 }));
		meshes.update(poses);
		const all = instanced(meshes.group).map((m) => m.count);
		const [body, hull] = instanced(meshes.group);
		const before = Array.from(body?.instanceMatrix.array ?? []);

		meshes.drawFirst(12);
		expect(body?.count).toBe(12);
		expect(hull?.count).toBe(12);
		// Two hands and two feet each, and a bow only for the first twelve who wear one.
		const counts = instanced(meshes.group).map((m) => m.count);
		expect(counts).toContain(24);
		const bows = designs.slice(0, 12).filter((d) => d.accessory === 'bow').length;
		expect(counts).toContain(bows);
		// Nobody moves: the ones drawn are where they were.
		expect(Array.from(body?.instanceMatrix.array ?? [])).toEqual(before);

		meshes.drawFirst(1);
		expect(body?.count).toBe(1);
		meshes.drawFirst(Number.POSITIVE_INFINITY);
		expect(instanced(meshes.group).map((m) => m.count)).toEqual(all);
	});
});
