// The avatars on screen: one instanced mesh per part, and its ink hull, for all the avatars that
// wear it, whatever their number. Each frame, every instance's matrix is written from the poses.
import * as THREE from 'three';
import { instancedToon } from '../kit/instancedToon';
import { dynamic } from '../kit/marks';
import { addVariants } from '../kit/variants';
import type { SceneKit } from '../sceneKit';
import { SCALE } from './body';
import { hasLids, type Design } from './design';
import type { Detail } from './detail';
import { JOINTS, PARTS, type Frame, type Look, type PartSpec } from './parts';
import type { Pose } from './pose';

export interface AvatarMeshes {
	/** Every part's mesh and hull. */
	readonly group: THREE.Group;
	/** Which set of parts it draws. */
	readonly detail: Detail;
	/** Places every part from the poses, one per design, in the designs' order. */
	update(poses: readonly Pose[]): void;
	/** Draws the other set of parts: every instance stays where it is, so nothing moves. */
	setDetail(detail: Detail): void;
	/**
	 * Draws the first `count` avatars only, in the designs' order, each part and its ink line. The
	 * others are still placed on every update, so they show where they are once drawn again.
	 */
	drawFirst(count: number): void;
}

interface Part {
	readonly spec: PartSpec;
	readonly mesh: THREE.InstancedMesh;
	readonly hull: THREE.InstancedMesh | null;
	/** The avatars that wear it, by their index among the designs. */
	readonly wearers: readonly number[];
}

/** How far a suspicious avatar lowers its eyes under its lids, and how far a look turns them. */
const LOWERED = -0.025;
const GLANCE = 0.012;

/** The attributes a part's geometry gets per instance: its avatar's colors and variant. */
function instanceAttributes(
	spec: PartSpec,
	wearers: readonly Design[],
): Map<string, THREE.InstancedBufferAttribute> {
	const out = new Map<string, THREE.InstancedBufferAttribute>();
	const count = wearers.length * spec.perAvatar;
	const { colors, variant } = spec;
	if (colors) {
		const slots = [0, 1, 2].map(() => new Float32Array(count * 3));
		const c = new THREE.Color();
		wearers.forEach((design, m) => {
			const three = colors(design);
			for (let k = 0; k < spec.perAvatar; k++) {
				three.forEach((hex, j) =>
					slots[j]?.set(c.set(hex).toArray(), (m * spec.perAvatar + k) * 3),
				);
			}
		});
		slots.forEach((array, j) => out.set(`iCol${j}`, new THREE.InstancedBufferAttribute(array, 3)));
	}
	if (variant) {
		const picks = new Float32Array(count);
		wearers.forEach((design, m) =>
			picks.fill(variant(design), m * spec.perAvatar, (m + 1) * spec.perAvatar),
		);
		out.set('iVariant', new THREE.InstancedBufferAttribute(picks, 1));
	}
	return out;
}

/** A part's geometry in one detail set, with its instance attributes. */
function geometryFor(
	spec: PartSpec,
	detail: Detail,
	attributes: ReadonlyMap<string, THREE.InstancedBufferAttribute>,
): THREE.BufferGeometry {
	const g = spec.geometry(detail);
	if (!spec.variant) g.deleteAttribute('aVariant');
	for (const [name, attribute] of attributes) g.setAttribute(name, attribute);
	return g;
}

export function createAvatarMeshes(
	{ materials, outline }: Pick<SceneKit, 'materials' | 'outline'>,
	designs: readonly Design[],
	initial: Detail,
): AvatarMeshes {
	const group = dynamic(new THREE.Group());
	const unlit = (): THREE.MeshBasicMaterial =>
		new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
	const blush = new THREE.MeshBasicMaterial({
		vertexColors: true,
		toneMapped: false,
		transparent: true,
		opacity: 0.55,
		depthWrite: false,
	});
	const looks = {
		toon: instancedToon(materials.gradientMap),
		toonVariants: instancedToon(materials.gradientMap, THREE.FrontSide, true),
		toonDoubleSided: instancedToon(materials.gradientMap, THREE.DoubleSide),
		unlit: unlit(),
		unlitVariants: unlit(),
		blush,
	};
	looks.unlitVariants.onBeforeCompile = addVariants;
	looks.unlitVariants.customProgramCacheKey = () => 'unlit-variants';
	const materialFor = (look: Look, variants: boolean): THREE.Material => {
		if (look === 'toon') return variants ? looks.toonVariants : looks.toon;
		if (look === 'unlit') return variants ? looks.unlitVariants : looks.unlit;
		return looks[look];
	};

	const attributes = new Map<PartSpec, Map<string, THREE.InstancedBufferAttribute>>();
	const parts: Part[] = [];
	for (const spec of PARTS) {
		const wearers = designs.flatMap((d, i) => (spec.wornBy(d) ? [i] : []));
		if (wearers.length === 0) continue;
		const own = instanceAttributes(spec, designs.filter(spec.wornBy));
		attributes.set(spec, own);
		const variants = spec.variant !== undefined;
		const lit = spec.look === 'toon' || spec.look === 'toonDoubleSided';
		const mesh = new THREE.InstancedMesh(
			geometryFor(spec, initial, own),
			materialFor(spec.look, variants),
			wearers.length * spec.perAvatar,
		);
		mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		mesh.frustumCulled = false;
		mesh.castShadow = spec.castShadow;
		mesh.receiveShadow = lit;
		group.add(mesh);
		const hull = spec.outline ? outline.hullForInstanced(mesh, undefined, variants) : null;
		if (hull) group.add(hull);
		parts.push({ spec, mesh, hull, wearers });
	}

	// Each avatar's frames, recomputed every frame into flat arrays of matrices.
	const n = designs.length;
	const frames: Record<Frame, Float32Array> = {
		body: new Float32Array(n * 16),
		eyes: new Float32Array(n * 16),
		pupils: new Float32Array(n * 16),
		arm: new Float32Array(n * 32),
		foot: new Float32Array(n * 32),
	};
	const root = new THREE.Matrix4();
	const body = new THREE.Matrix4();
	const eyes = new THREE.Matrix4();
	const local = new THREE.Matrix4();
	const out = new THREE.Matrix4();
	const turn = new THREE.Quaternion();
	const tilt = new THREE.Euler();
	const at = new THREE.Vector3();
	const size = new THREE.Vector3();
	const up = new THREE.Vector3(0, 1, 0);
	const [armX, armY] = JOINTS.arm;
	const [footX, footY, footZ] = JOINTS.foot;

	let detail = initial;
	return {
		group,
		get detail() {
			return detail;
		},
		update(poses) {
			for (let i = 0; i < n; i++) {
				const p = poses[i];
				const design = designs[i];
				if (!p || !design) continue;
				root.compose(
					at.set(p.x, p.y, p.z),
					turn.setFromAxisAngle(up, p.facing),
					size.setScalar(SCALE),
				);
				tilt.set(p.lean, 0, p.sway);
				local.compose(
					at.set(0, p.hop, 0),
					turn.setFromEuler(tilt),
					size.set(1 - p.breath * 0.015, 1 + p.breath * 0.025, 1 - p.breath * 0.015),
				);
				body.multiplyMatrices(root, local);
				body.toArray(frames.body, i * 16);
				local.makeScale(1, p.eyes, 1).setPosition(0, JOINTS.eyes, 0);
				eyes.multiplyMatrices(body, local);
				eyes.toArray(frames.eyes, i * 16);
				local.makeTranslation(design.look * GLANCE, hasLids(design.mood) ? LOWERED : 0, 0);
				out.multiplyMatrices(eyes, local).toArray(frames.pupils, i * 16);
				for (const [k, side] of [
					[0, -1],
					[1, 1],
				] as const) {
					local.makeRotationZ(side * p.arms[k]).setPosition(side * armX, armY, 0);
					out.multiplyMatrices(body, local).toArray(frames.arm, (i * 2 + k) * 16);
					local.makeTranslation(side * footX, footY, footZ + p.feet[k]);
					out.multiplyMatrices(root, local).toArray(frames.foot, (i * 2 + k) * 16);
				}
			}
			for (const { spec, mesh, wearers } of parts) {
				const source = frames[spec.frame];
				const target = mesh.instanceMatrix.array;
				const per = spec.perAvatar * 16;
				wearers.forEach((avatar, m) => {
					target.set(source.subarray(avatar * per, (avatar + 1) * per), m * per);
				});
				mesh.instanceMatrix.needsUpdate = true;
			}
		},
		setDetail(next) {
			if (next === detail) return;
			detail = next;
			for (const { spec, mesh, hull } of parts) {
				const old = mesh.geometry;
				mesh.geometry = geometryFor(spec, next, attributes.get(spec) ?? new Map());
				if (hull) hull.geometry = mesh.geometry;
				old.dispose();
			}
		},
		drawFirst(count) {
			for (const { spec, mesh, hull, wearers } of parts) {
				// The wearers come in the designs' order, so the first avatars' instances come first.
				let drawn = 0;
				while (drawn < wearers.length && (wearers[drawn] ?? count) < count) drawn++;
				mesh.count = drawn * spec.perAvatar;
				if (hull) hull.count = mesh.count;
			}
		},
	};
}
