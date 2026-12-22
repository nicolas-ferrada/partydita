// The avatars on screen: one instanced mesh per part, and its ink hull, for all the avatars that
// wear it, whatever their number. Each part's instances are given out again only when someone
// comes, goes or changes, and each frame every instance's matrix is written from the poses.
import * as THREE from 'three';
import { instancedToon } from '../kit/instancedToon';
import { dynamic } from '../kit/marks';
import { addVariants } from '../kit/variants';
import type { SceneKit } from '../sceneKit';
import { SCALE, TIP_PIVOT } from './body';
import type { Design } from './design';
import type { Detail } from './detail';
import { JOINTS, PARTS, type Frame, type Look, type PartSpec } from './parts';
import { patterned } from './patterns';
import { BREATH, type Pose } from './pose';

/**
 * One avatar as the meshes draw it: its design, whether it's dimmed, as one who's away, and whether
 * it's sooty, as a stunt that scorched it leaves it for a moment.
 */
export interface Appearance {
	readonly design: Design;
	readonly dimmed: boolean;
	readonly sooty?: boolean;
}

export interface AvatarMeshes {
	/** Every part's mesh and hull. */
	readonly group: THREE.Group;
	/** Which set of parts it draws. */
	readonly detail: Detail;
	/**
	 * Draws `avatars`, in that order, from now on: each part goes to those who wear it, in their
	 * colors, dimmed or not. Called when someone comes, goes or changes, never on every frame. The
	 * meshes grow to hold however many there are.
	 */
	assign(avatars: readonly Appearance[]): void;
	/** Places every part from the poses, one per avatar, in the order they were assigned. */
	update(poses: readonly Pose[]): void;
	/** Draws the other set of parts: every instance stays where it is, so nothing moves. */
	setDetail(detail: Detail): void;
	/**
	 * Draws the first `count` avatars only, in the order assigned, each part and its ink line. The
	 * others are still placed on every update, so they show where they are once drawn again.
	 */
	drawFirst(count: number): void;
	/**
	 * Calls `compile` with every part shown, even one that nobody drawn wears, and hides those again
	 * after: their programs are then ready before anyone wears them.
	 */
	whileAllShown(compile: () => void): void;
}

interface Part {
	readonly spec: PartSpec;
	/** The mesh and its hull, hidden while the part draws no instance, so they cost no draw. */
	readonly holder: THREE.Group;
	readonly mesh: THREE.InstancedMesh;
	readonly hull: THREE.InstancedMesh | null;
	/** Its instances' colors, variant and pattern, which its geometry carries. */
	attributes: ReadonlyMap<string, THREE.InstancedBufferAttribute>;
	/**
	 * The set its geometry is built in, or none until someone wears it, so that the plaza's start
	 * builds only the parts worn. A part nobody wears keeps the one it has until someone does, so that
	 * a change of framing builds only the parts on screen.
	 */
	built: Detail | null;
	/** The avatars that wear it, by their place in the order assigned. */
	wearers: readonly number[];
}

/** How many avatars the meshes hold at first: past it, they grow to twice as many each time. */
const FIRST_CAPACITY = 16;

/**
 * What an away member's colors are multiplied by, in linear color: about 60% as bright and a little
 * cooler, as in the dusk's shade.
 */
const DIMMED = [0.32, 0.32, 0.4] as const;
const UNDIMMED = [1, 1, 1] as const;
/**
 * What a sooty avatar's skin, its body, arms and feet, is multiplied by, in linear color: charred
 * nearly black, a little warm, so that its eyes stand out white.
 */
const SOOT = [0.12, 0.11, 0.1] as const;

/** How far a look turns the eyes. */
const GLANCE = 0.012;

/** How high its middle is in its own units, which it tips over about (`TIP_PIVOT`). */
const PIVOT = TIP_PIVOT / SCALE;

/** How far what it wears on its head tilts for each metre it's knocked up, in radians. */
const HAT_TILT = 0.7;

/**
 * A part's attributes per instance, for `capacity` avatars: its avatars' colors, variant and
 * pattern.
 */
function attributesFor(
	spec: PartSpec,
	capacity: number,
): Map<string, THREE.InstancedBufferAttribute> {
	const out = new Map<string, THREE.InstancedBufferAttribute>();
	const count = capacity * spec.perAvatar;
	if (spec.colors) {
		for (let j = 0; j < 3; j++)
			out.set(`iCol${j}`, new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
	}
	if (spec.variant)
		out.set('iVariant', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
	if (spec.pattern)
		out.set('iPattern', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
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

/** Room for `count` instances' matrices, rewritten on every frame. */
function matrices(count: number): THREE.InstancedBufferAttribute {
	const attribute = new THREE.InstancedBufferAttribute(new Float32Array(count * 16), 16);
	attribute.setUsage(THREE.DynamicDrawUsage);
	return attribute;
}

/** Room for `count` instances' color multipliers, each undimmed. */
const tints = (count: number): THREE.InstancedBufferAttribute =>
	new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);

export function createAvatarMeshes(
	{ materials, outline }: Pick<SceneKit, 'materials' | 'outline'>,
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
		toonPatterned: patterned(instancedToon(materials.gradientMap)),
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

	let capacity = FIRST_CAPACITY;
	let detail = initial;
	// Every part is there from the start, even one nobody wears yet: anyone may come wearing it. Its
	// geometry is empty until then, which its programs don't depend on.
	const parts: Part[] = PARTS.map((spec) => {
		const attributes = attributesFor(spec, capacity);
		const variants = spec.variant !== undefined;
		const lit = spec.look !== 'unlit' && spec.look !== 'blush';
		const mesh = new THREE.InstancedMesh(
			new THREE.BufferGeometry(),
			materialFor(spec.look, variants),
			capacity * spec.perAvatar,
		);
		mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		mesh.instanceColor = tints(capacity * spec.perAvatar);
		mesh.frustumCulled = false;
		mesh.castShadow = spec.castShadow;
		mesh.receiveShadow = lit;
		const holder = new THREE.Group();
		holder.add(mesh);
		const hull = spec.outline ? outline.hullForInstanced(mesh, undefined, variants) : null;
		if (hull) holder.add(hull);
		group.add(holder);
		return { spec, holder, mesh, hull, attributes, built: null, wearers: [] };
	});

	/** Builds the part's geometry in `set`, with its attributes, for its mesh and its hull. */
	const rebuild = (part: Part, set: Detail): void => {
		const { spec, mesh, hull } = part;
		const old = mesh.geometry;
		mesh.geometry = geometryFor(spec, set, part.attributes);
		if (hull) hull.geometry = mesh.geometry;
		part.built = set;
		old.dispose();
	};

	// Each avatar's frames, recomputed every frame into flat arrays of matrices.
	const framesFor = (n: number): Record<Frame, Float32Array> => ({
		body: new Float32Array(n * 16),
		hat: new Float32Array(n * 16),
		eyes: new Float32Array(n * 16),
		pupils: new Float32Array(n * 16),
		arm: new Float32Array(n * 32),
		foot: new Float32Array(n * 32),
	});
	let frames = framesFor(capacity);
	let avatars: readonly Appearance[] = [];
	let limit = Number.POSITIVE_INFINITY;
	let showingAll = false;

	/** Makes room for `needed` avatars, twice as many as before each time, keeping every mesh. */
	const grow = (needed: number): void => {
		while (capacity < needed) capacity *= 2;
		for (const part of parts) {
			const { spec, mesh, hull } = part;
			const count = capacity * spec.perAvatar;
			// Frees the GPU buffers of its instances. The mesh stays in the scene, and uploads them anew
			// at their new size when it's next drawn.
			mesh.dispose();
			hull?.dispose();
			mesh.instanceMatrix = matrices(count);
			mesh.instanceColor = tints(count);
			if (hull) hull.instanceMatrix = mesh.instanceMatrix;
			part.attributes = attributesFor(spec, capacity);
			if (part.built) rebuild(part, part.built);
		}
		frames = framesFor(capacity);
	};

	/** Writes each wearer's colors, variant, pattern and tint into the part's instances. */
	const paint = (part: Part): void => {
		const { spec, mesh, attributes, wearers } = part;
		const c = new THREE.Color();
		const per = spec.perAvatar;
		const slots = [0, 1, 2].map((j) => attributes.get(`iCol${j}`)?.array);
		const picks = attributes.get('iVariant')?.array;
		const patterns = attributes.get('iPattern')?.array;
		const tint = mesh.instanceColor?.array;
		wearers.forEach((avatar, m) => {
			const shown = avatars[avatar];
			if (!shown) return;
			const three = spec.colors?.(shown.design);
			const variant = spec.variant?.(shown.design) ?? 0;
			const pattern = spec.pattern?.(shown.design) ?? 0;
			for (let k = 0; k < per; k++) {
				const i = m * per + k;
				three?.forEach((hex, j) => slots[j]?.set(c.set(hex).toArray(), i * 3));
				if (picks) picks[i] = variant;
				if (patterns) patterns[i] = pattern;
				const own = shown.dimmed ? DIMMED : UNDIMMED;
				if (shown.sooty && spec.soots) {
					tint?.set([own[0] * SOOT[0], own[1] * SOOT[1], own[2] * SOOT[2]], i * 3);
				} else {
					tint?.set(own, i * 3);
				}
			}
		});
		for (const attribute of attributes.values()) attribute.needsUpdate = true;
		if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
	};

	/** Draws the wearers among the first `limit` avatars, and hides each part that draws none. */
	const applyLimit = (): void => {
		for (const { spec, holder, mesh, hull, wearers } of parts) {
			// The wearers come in the order assigned, so the first avatars' instances come first.
			let drawn = 0;
			while (drawn < wearers.length && (wearers[drawn] ?? limit) < limit) drawn++;
			mesh.count = drawn * spec.perAvatar;
			if (hull) hull.count = mesh.count;
			holder.visible = showingAll || drawn > 0;
		}
	};

	const root = new THREE.Matrix4();
	const body = new THREE.Matrix4();
	const tipped = new THREE.Matrix4();
	const eyes = new THREE.Matrix4();
	const local = new THREE.Matrix4();
	const out = new THREE.Matrix4();
	const turn = new THREE.Quaternion();
	const tilt = new THREE.Euler();
	// Raised from the side about its forward axis first, then swung forward about the vertical.
	const armTurn = new THREE.Euler(0, 0, 0, 'YXZ');
	const at = new THREE.Vector3();
	const size = new THREE.Vector3();
	const up = new THREE.Vector3(0, 1, 0);
	const [armX, armY] = JOINTS.arm;
	const [footX, footY, footZ] = JOINTS.foot;

	return {
		group,
		get detail() {
			return detail;
		},
		assign(next) {
			if (next.length > capacity) grow(next.length);
			avatars = next;
			for (const part of parts) {
				part.wearers = next.flatMap((shown, i) => (part.spec.wornBy(shown.design) ? [i] : []));
				if (part.wearers.length > 0 && part.built !== detail) rebuild(part, detail);
				paint(part);
			}
			applyLimit();
		},
		update(poses) {
			for (let i = 0; i < avatars.length; i++) {
				const p = poses[i];
				const shown = avatars[i];
				if (!p || !shown) continue;
				root.compose(
					at.set(p.x, p.y, p.z),
					turn.setFromAxisAngle(up, p.facing),
					size.setScalar(SCALE * p.scale),
				);
				if (p.tip !== 0 || p.squash !== 0) {
					// Squashed from its feet, then tipped over about its middle, feet and all.
					tipped.makeTranslation(0, PIVOT, 0);
					tipped.multiply(local.makeRotationX(p.tip));
					tipped.multiply(local.makeTranslation(0, -PIVOT, 0));
					const wide = 1 + p.squash / 2;
					tipped.multiply(local.makeScale(wide, 1 - p.squash, wide));
					root.multiply(tipped);
				}
				tilt.set(p.lean, 0, p.sway);
				local.compose(
					at.set(0, p.hop, 0),
					turn.setFromEuler(tilt),
					size.set(
						1 - p.breath * BREATH.across,
						1 + p.breath * BREATH.up,
						1 - p.breath * BREATH.across,
					),
				);
				body.multiplyMatrices(root, local);
				body.toArray(frames.body, i * 16);
				// What it wears on its head, which a stunt may knock up off it, tilting as it goes.
				local.makeRotationZ(p.hat * HAT_TILT).setPosition(0, p.hat / SCALE, 0);
				out.multiplyMatrices(body, local).toArray(frames.hat, i * 16);
				local.makeScale(1, p.eyes, 1).setPosition(0, JOINTS.eyes, 0);
				eyes.multiplyMatrices(body, local);
				eyes.toArray(frames.eyes, i * 16);
				const { design } = shown;
				local.makeTranslation(design.look * GLANCE, 0, 0);
				out.multiplyMatrices(eyes, local).toArray(frames.pupils, i * 16);
				for (const [k, side] of [
					[0, -1],
					[1, 1],
				] as const) {
					armTurn.set(0, -side * p.reach[k], side * p.arms[k]);
					local.makeRotationFromEuler(armTurn).setPosition(side * armX, armY, 0);
					out.multiplyMatrices(body, local).toArray(frames.arm, (i * 2 + k) * 16);
					local.makeTranslation(side * footX, footY, footZ + p.feet[k]);
					out.multiplyMatrices(root, local).toArray(frames.foot, (i * 2 + k) * 16);
				}
			}
			for (const { spec, mesh, wearers } of parts) {
				if (wearers.length === 0) continue;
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
			for (const part of parts) if (part.wearers.length > 0) rebuild(part, next);
		},
		drawFirst(count) {
			limit = count;
			applyLimit();
		},
		whileAllShown(compile) {
			showingAll = true;
			for (const { holder } of parts) holder.visible = true;
			try {
				compile();
			} finally {
				showingAll = false;
				applyLimit();
			}
		},
	};
}
