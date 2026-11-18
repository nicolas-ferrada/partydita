import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { tint } from '../kit/color';
import { createMaterials } from '../kit/materials';
import { createOutline } from '../outline';
import { createRandom } from '../random';
import {
	ACCESSORIES,
	FACES,
	MOODS,
	MOUTHS,
	mouthOf,
	NECKS,
	PATTERNS,
	PLAYER,
	walkerDesigns,
	type Design,
} from './design';
import { SCALE, TIP_PIVOT } from './body';
import { createAvatarMeshes, type Appearance } from './meshes';
import { PARTS } from './parts';
import { patternColor, patternOf } from './patterns';
import { OWN_COLORED } from './pieces';
import { restPose } from './pose';

const kit = () => ({ materials: createMaterials(), outline: createOutline() });
const crowd = (walkers: number): Design[] => [PLAYER, ...walkerDesigns(walkers, createRandom(5))];
const shown = (designs: readonly Design[], dimmed = false): Appearance[] =>
	designs.map((design) => ({ design, dimmed }));
const instanced = (group: THREE.Object3D): THREE.InstancedMesh[] => {
	const found: THREE.InstancedMesh[] = [];
	group.traverse((o) => {
		if (o instanceof THREE.InstancedMesh) found.push(o);
	});
	return found;
};
/** The meshes and hulls the renderer would draw: those under nothing hidden. */
const drawn = (group: THREE.Object3D): THREE.InstancedMesh[] => {
	const found: THREE.InstancedMesh[] = [];
	group.traverseVisible((o) => {
		if (o instanceof THREE.InstancedMesh) found.push(o);
	});
	return found;
};
/** The meshes built with these designs assigned. */
function meshesFor(designs: readonly Design[]) {
	const meshes = createAvatarMeshes(kit(), 'far');
	meshes.assign(shown(designs));
	return meshes;
}

describe('createAvatarMeshes', () => {
	it('draws each part as one instanced mesh, and its hull, however many avatars wear it', () => {
		const some = meshesFor(crowd(30));
		const more = meshesFor(crowd(60));
		// Every part is there, worn or not: the 60 add instances, not meshes.
		const parts = PARTS.length;
		const hulls = PARTS.filter((p) => p.outline).length;
		expect(instanced(some.group)).toHaveLength(parts + hulls);
		expect(instanced(more.group)).toHaveLength(parts + hulls);
		const body = instanced(more.group)[0];
		expect(body?.count).toBe(61);
	});

	it('colors every piece, somewhere on it, in its avatar’s accent, but those of their own colors', () => {
		const slots = [
			['accessory', ACCESSORIES],
			['face', FACES],
			['neck', NECKS],
		] as const;
		for (const detail of ['near', 'far'] as const) {
			for (const [slot, names] of slots) {
				const own: readonly string[] = OWN_COLORED[slot];
				for (const name of names) {
					const part = PARTS.find((p) => p.key === name);
					const marks = part?.geometry(detail).getAttribute('aSlot').array ?? [];
					// Slot 0 is the accent's: each of its other colors derives from it.
					expect(Array.from(marks).some((mark) => mark === 0)).toBe(!own.includes(name));
					const worn = { ...PLAYER, accessory: null, [slot]: name, accent: '#123456' };
					expect(part?.wornBy(worn)).toBe(true);
					expect(part?.colors?.(worn)[0]).toBe('#123456');
				}
			}
		}
	});

	it('builds every piece in both sets, the near one the rounder, and no taller than a top hat', () => {
		const height = (name: string, detail: 'near' | 'far'): number => {
			const geometry = PARTS.find((p) => p.key === name)?.geometry(detail);
			geometry?.computeBoundingBox();
			return geometry?.boundingBox?.max.y ?? Number.POSITIVE_INFINITY;
		};
		const vertices = (name: string, detail: 'near' | 'far'): number =>
			PARTS.find((p) => p.key === name)
				?.geometry(detail)
				.getAttribute('position').count ?? 0;
		for (const name of [...ACCESSORIES, ...FACES, ...NECKS]) {
			expect(vertices(name, 'far')).toBeGreaterThan(0);
			expect(vertices(name, 'far')).toBeLessThanOrEqual(vertices(name, 'near'));
			// Under the crown of a top hat, which the camera's framings and the portraits keep in.
			expect(height(name, 'near')).toBeLessThanOrEqual(height('tophat', 'near') + 1e-6);
		}
		// Each part its own, whatever slot wears it.
		expect(new Set(PARTS.map((p) => p.key)).size).toBe(PARTS.length);
	});

	it('draws a pattern with the body, in the accent or a lighter body, and with no part of its own', () => {
		const patterned = PATTERNS.map((pattern): Design => ({
			...PLAYER,
			pattern,
			accent: '#123456',
		}));
		const designs = [PLAYER, ...patterned];
		const meshes = meshesFor(designs);
		// A pattern adds no draw: the same parts are drawn as for the plain one alone.
		expect(drawn(meshes.group)).toHaveLength(drawn(meshesFor([PLAYER]).group).length);
		const body = instanced(meshes.group)[0];
		const picks = Array.from(body?.geometry.getAttribute('iPattern').array ?? []);
		expect(picks.slice(0, designs.length)).toEqual(designs.map((d) => patternOf(d)));
		expect(new Set(picks.slice(1, designs.length)).size).toBe(PATTERNS.length);
		expect(picks[0]).toBe(0);
		// Its color, the body's second, which only the pattern takes.
		const color = new THREE.Color();
		const second = (i: number): string =>
			`#${color.fromArray(body?.geometry.getAttribute('iCol1').array ?? [], i * 3).getHexString()}`;
		for (const [i, design] of designs.entries()) {
			expect(second(i)).toBe(patternColor(design).toLowerCase());
		}
		const belly = { ...PLAYER, pattern: 'belly' } as const;
		expect(patternColor(belly)).toBe(tint(PLAYER.color, 0.45));
		expect(patternColor({ ...belly, pattern: 'stripes' })).toBe(PLAYER.accent);
		expect(patternColor({ ...belly, pattern: 'dots' })).toBe(PLAYER.accent);
	});

	it('gives a part only to the avatars that wear it', () => {
		const designs = crowd(30);
		const meshes = meshesFor(designs);
		const bows = designs.filter((d) => d.accessory === 'bow').length;
		const counts = instanced(meshes.group).map((m) => m.count);
		expect(counts).toContain(bows);
		expect(counts).toContain(designs.length * 2);
	});

	it('hides a part nobody wears, which then costs no draw, and shows it while compiling', () => {
		const meshes = meshesFor([PLAYER]);
		const worn = PARTS.filter((p) => p.wornBy(PLAYER)).length;
		const wornHulls = PARTS.filter((p) => p.wornBy(PLAYER) && p.outline).length;
		expect(drawn(meshes.group)).toHaveLength(worn + wornHulls);
		let compiled = 0;
		meshes.whileAllShown(() => (compiled = drawn(meshes.group).length));
		expect(compiled).toBe(instanced(meshes.group).length);
		expect(drawn(meshes.group)).toHaveLength(worn + wornHulls);
	});

	it('shows each avatar the mouth of its mood', () => {
		const designs = crowd(12);
		const meshes = meshesFor(designs);
		const mouth = instanced(meshes.group).find(
			(m) => m.geometry.hasAttribute('iVariant') && !m.geometry.hasAttribute('iCol0'),
		);
		const picks = Array.from(mouth?.geometry.getAttribute('iVariant').array ?? []).slice(
			0,
			designs.length,
		);
		expect(picks).toEqual(designs.map((d) => MOUTHS.indexOf(mouthOf(d.mood))));
	});

	it('keeps every avatar’s eyes wide open in every mood, with no lids and the pupils level', () => {
		expect(PARTS.find((part) => part.key === 'eyes')?.variant).toBeUndefined();
		const designs = MOODS.map((mood): Design => ({ ...PLAYER, mood, look: 0 }));
		const meshes = meshesFor(designs);
		meshes.update(designs.map(() => restPose()));
		const pupils = meshes.group.children[PARTS.findIndex((part) => part.key === 'pupils')]
			?.children[0] as THREE.InstancedMesh;
		const at = new THREE.Matrix4();
		const heights = designs.map((_, i) => {
			pupils.getMatrixAt(i, at);
			return new THREE.Vector3().setFromMatrixPosition(at).y;
		});
		for (const height of heights) expect(height).toBeCloseTo(heights[0] ?? NaN, 6);
	});

	it('swings a raised arm forward by its reach, the way it points on the ground', () => {
		const meshes = meshesFor([PLAYER]);
		const holder = meshes.group.children[PARTS.findIndex((p) => p.key === 'arm')];
		const arm = holder?.children[0];
		if (!(arm instanceof THREE.InstancedMesh)) throw new Error('no arm');
		const pose = restPose();
		pose.facing = 0.4;
		pose.arms[0] = pose.arms[1] = Math.PI / 2;
		pose.reach[0] = 0.3;
		pose.reach[1] = 0.7;
		meshes.update([pose]);
		const at = new THREE.Matrix4();
		for (const [k, side] of [
			[0, -1],
			[1, 1],
		] as const) {
			arm.getMatrixAt(k, at);
			const joint = new THREE.Vector3().applyMatrix4(at);
			// The arm hangs down its own -y from the joint.
			const way = new THREE.Vector3(0, -1, 0).applyMatrix4(at).sub(joint);
			expect(way.y).toBeCloseTo(0, 6);
			const expected = pose.facing + side * (Math.PI / 2 - pose.reach[k]);
			expect(Math.atan2(way.x, way.z)).toBeCloseTo(expected, 6);
		}
	});

	it('places each avatar where its pose says, at the size it says', () => {
		const meshes = meshesFor(crowd(2));
		const poses = [restPose(), restPose(), restPose()];
		poses.forEach((p, i) => {
			p.x = i * 2;
			p.z = -i;
		});
		const [, , third] = poses;
		if (third) third.scale = 0.5;
		meshes.update(poses);
		const body = instanced(meshes.group)[0];
		const at = new THREE.Matrix4();
		const where = new THREE.Vector3();
		const size = new THREE.Vector3();
		for (let i = 0; i < 3; i++) {
			body?.getMatrixAt(i, at);
			where.setFromMatrixPosition(at);
			expect(where.x).toBeCloseTo(i * 2);
			expect(where.z).toBeCloseTo(-i);
		}
		const scaleOf = (i: number): number => {
			body?.getMatrixAt(i, at);
			return size.setFromMatrixScale(at).x;
		};
		expect(scaleOf(2) / scaleOf(0)).toBeCloseTo(0.5, 2);
	});

	it('swaps to the other set of parts with every instance where it was', () => {
		const meshes = meshesFor(crowd(30));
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

	it('builds a part only once someone comes wearing it, in the set drawn then', () => {
		const meshes = meshesFor([PLAYER]);
		const hatted: Design = { ...PLAYER, accessory: 'tophat' };
		// Each part's mesh comes first in its own holder, in the parts' order.
		const holder = meshes.group.children[PARTS.findIndex((p) => p.key === 'tophat')];
		const [hat] = holder ? instanced(holder) : [];
		const built = (set: 'near' | 'far'): number =>
			PARTS.find((p) => p.key === 'tophat')
				?.geometry(set)
				.getAttribute('position').count ?? -1;
		expect(hat?.geometry.hasAttribute('position')).toBe(false);
		meshes.setDetail('near');
		expect(hat?.geometry.hasAttribute('position')).toBe(false);
		// Many avatars before anyone wears it: it's built with room for them all.
		meshes.assign(shown(Array.from({ length: 40 }, () => PLAYER)));
		meshes.assign(shown([...Array.from({ length: 40 }, () => PLAYER), hatted]));
		expect(hat?.geometry.getAttribute('position').count).toBe(built('near'));
		expect(hat?.geometry.getAttribute('iCol0').count).toBeGreaterThanOrEqual(41);
		expect(hat?.count).toBe(1);
		// Given up, it keeps what it built, and a change of framing builds it no more.
		const near = hat?.geometry;
		meshes.assign(shown([PLAYER]));
		meshes.setDetail('far');
		expect(hat?.geometry).toBe(near);
		meshes.assign(shown([hatted]));
		expect(hat?.geometry.getAttribute('position').count).toBe(built('far'));
	});

	it('draws the first avatars only, each part and its hull, and all of them again', () => {
		const designs = crowd(30);
		const meshes = meshesFor(designs);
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

	it('gives the instances out again as avatars come and go, keeping the draws it limits to', () => {
		const designs = crowd(3);
		const meshes = createAvatarMeshes(kit(), 'far');
		meshes.drawFirst(2);
		meshes.assign(shown(designs));
		const [body] = instanced(meshes.group);
		expect(body?.count).toBe(2);
		meshes.assign(shown(designs.slice(0, 1)));
		expect(body?.count).toBe(1);
		// The same objects all along, as the quality's switches keep them.
		expect(instanced(meshes.group)[0]).toBe(body);
	});

	it('grows to hold more avatars than it first had room for, with every mesh kept', () => {
		const meshes = meshesFor(crowd(3));
		const before = instanced(meshes.group);
		const [body, hull] = before;
		const designs = crowd(40);
		meshes.assign(shown(designs));
		expect(instanced(meshes.group)).toEqual(before);
		expect(body?.count).toBe(41);
		expect(hull?.count).toBe(41);
		expect(hull?.instanceMatrix).toBe(body?.instanceMatrix);
		expect(hull?.geometry).toBe(body?.geometry);
		const poses = designs.map((_, i) => ({ ...restPose(), x: i * 0.25 }));
		meshes.update(poses);
		const at = new THREE.Matrix4();
		body?.getMatrixAt(40, at);
		expect(new THREE.Vector3().setFromMatrixPosition(at).x).toBeCloseTo(40 * 0.25);
	});

	it("dims an away avatar's every part, and only its", () => {
		const designs = [PLAYER, PLAYER, PLAYER];
		const meshes = createAvatarMeshes(kit(), 'far');
		meshes.assign(designs.map((design, i) => ({ design, dimmed: i === 1 })));
		const color = new THREE.Color();
		const brightness = (mesh: THREE.InstancedMesh, avatar: number): number => {
			mesh.getColorAt(avatar * (mesh.count / designs.length), color);
			return color.r;
		};
		const worn = drawn(meshes.group).filter((m) => m.instanceColor);
		expect(worn).toHaveLength(PARTS.filter((p) => p.wornBy(PLAYER)).length);
		for (const mesh of worn) {
			expect(brightness(mesh, 0)).toBe(1);
			expect(brightness(mesh, 1)).toBeLessThan(0.5);
			expect(brightness(mesh, 2)).toBe(1);
		}
		// Back, it's as bright as the others.
		meshes.assign(shown(designs));
		for (const mesh of worn) expect(brightness(mesh, 1)).toBe(1);
	});

	it('darkens a sooty avatar’s skin alone, its eyes and what it wears as they were', () => {
		const designs = [PLAYER, PLAYER];
		const meshes = createAvatarMeshes(kit(), 'far');
		meshes.assign(designs.map((design, i) => ({ design, dimmed: false, sooty: i === 1 })));
		const color = new THREE.Color();
		PARTS.forEach((part, p) => {
			if (!part.wornBy(PLAYER)) return;
			const mesh = meshes.group.children[p]?.children[0];
			if (!(mesh instanceof THREE.InstancedMesh)) throw new Error(`no ${part.key}`);
			mesh.getColorAt(part.perAvatar, color);
			if (part.soots) expect(color.r, part.key).toBeLessThan(0.2);
			else expect(color.r, part.key).toBe(1);
			mesh.getColorAt(0, color);
			expect(color.r, part.key).toBe(1);
		});
		expect(PARTS.filter((p) => p.soots).map((p) => p.key)).toEqual(['body', 'arm', 'foot']);
	});

	it('knocks what an avatar wears on its head up off it, and that alone', () => {
		const meshes = meshesFor([PLAYER]);
		const partOf = (key: string): THREE.InstancedMesh => {
			const mesh = meshes.group.children[PARTS.findIndex((p) => p.key === key)]?.children[0];
			if (!(mesh instanceof THREE.InstancedMesh)) throw new Error(`no ${key}`);
			return mesh;
		};
		const where = (key: string): THREE.Vector3 => {
			const at = new THREE.Matrix4();
			partOf(key).getMatrixAt(0, at);
			return new THREE.Vector3().setFromMatrixPosition(at);
		};
		const accessory = PLAYER.accessory ?? 'bow';
		const pose = restPose();
		meshes.update([pose]);
		const hat = where(accessory);
		const body = where('body');
		pose.hat = 0.4;
		meshes.update([pose]);
		expect(where(accessory).y - hat.y).toBeCloseTo(0.4, 6);
		expect(where('body').y).toBeCloseTo(body.y, 9);
		expect(PARTS.filter((p) => p.frame === 'hat').map((p) => p.key)).toEqual([...ACCESSORIES]);
	});

	it('tips the whole avatar over about its middle, its feet too, back when the tip is negative', () => {
		const meshes = meshesFor([PLAYER]);
		const footOf = (): THREE.Vector3 => {
			const mesh = meshes.group.children[PARTS.findIndex((p) => p.key === 'foot')]?.children[0];
			if (!(mesh instanceof THREE.InstancedMesh)) throw new Error('no foot');
			const at = new THREE.Matrix4();
			mesh.getMatrixAt(0, at);
			return new THREE.Vector3().setFromMatrixPosition(at);
		};
		const body = instanced(meshes.group)[0];
		const pose = restPose();
		pose.tip = -Math.PI / 2;
		meshes.update([pose]);
		const at = new THREE.Matrix4();
		body?.getMatrixAt(0, at);
		// Its top, once up, now points back, away from where it faces (+z).
		const up = new THREE.Vector3(0, 1, 0).transformDirection(at);
		expect(up.z).toBeCloseTo(-1, 6);
		// Its middle stays where it was, and its feet swing forward, off the ground.
		const middle = new THREE.Vector3(0, TIP_PIVOT / SCALE, 0).applyMatrix4(at);
		expect(middle.y).toBeCloseTo(TIP_PIVOT, 6);
		expect(middle.z).toBeCloseTo(0, 6);
		const foot = footOf();
		expect(foot.y).toBeGreaterThan(0.2);
		expect(foot.z).toBeGreaterThan(0.2);
	});
});
