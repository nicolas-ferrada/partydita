// The plaza's world: the sky, the light, the ground, the houses, the table, the stage and every
// prop, built once and then merged into a few draw calls, what stands on the table's top in draws of
// its own, which a dressing of the table clears.
import * as THREE from 'three';
import type { Mood } from './dressing/dressing';
import { placed } from './kit/shapes';
import { PROPS, type Prop } from './layout';
import { mergeStatic } from './merge';
import { buildBench } from './props/bench';
import { buildFountain } from './props/fountain';
import { buildLampPost } from './props/lampPost';
import { buildMast } from './props/mast';
import { buildPlainTop } from './props/plainTop';
import { buildPot } from './props/pot';
import { buildStage } from './props/stage';
import type { SignLogo } from './props/stageSign';
import { buildTable } from './props/table';
import { buildPalm, buildTree } from './props/trees';
import type { SceneKit } from './sceneKit';
import { buildFacades } from './world/facades';
import { buildGround } from './world/ground';
import { buildHouses } from './world/houses';
import { buildLight } from './world/light';
import { moodLight } from './world/mood';
import { buildSky, type Sky } from './world/sky';
import { buildSkyline } from './world/skyline';

/** The built world, and the textures it fills in after the first frame. */
export interface World {
	readonly sky: Sky;
	/** The low sun, which casts the plaza's one shadow. */
	readonly sun: THREE.DirectionalLight;
	/** The houses' facades, from the facade atlas. */
	readonly facades: THREE.Texture;
	readonly logo: SignLogo;
	/** What stands on the table with no dressing on: a little of each game round the prize wheel. */
	readonly plain: THREE.Object3D;
	/** Puts a dressing's mood on the plaza's light and sky. */
	readonly setMood: (mood: Mood) => void;
}

/** A prop from the layout, built by its kind. */
export function buildProp(kit: SceneKit, prop: Prop): THREE.Group {
	switch (prop.kind) {
		case 'bench':
			return buildBench(kit);
		case 'lampPost':
			return buildLampPost(kit);
		case 'mast':
			return buildMast(kit);
		case 'pot':
			return buildPot(kit, prop.plant, prop.color);
		case 'tree':
			return buildTree(kit, prop.size, prop.fruit);
		case 'palm':
			return buildPalm(kit, prop.size);
	}
}

async function buildProps(
	kit: SceneKit,
	root: THREE.Object3D,
	pause: () => Promise<void>,
): Promise<void> {
	for (const prop of PROPS) {
		await pause();
		placed(root, buildProp(kit, prop), prop.at.x, prop.at.z);
	}
}

/**
 * Builds the world into `scene` and `root`, piece by piece, awaiting `pause` between the pieces,
 * where the page may take a turn.
 */
export async function buildWorld(
	kit: SceneKit,
	scene: THREE.Scene,
	root: THREE.Object3D,
	pause: () => Promise<void>,
): Promise<World> {
	const sky = buildSky(kit);
	scene.add(sky.mesh);
	const lights = buildLight(scene, root);
	await pause();
	buildGround(kit, root);
	await pause();
	buildSkyline(root);
	await pause();
	const houses = buildHouses(kit, root);
	await pause();
	const logo = buildStage(kit, root);
	await pause();
	buildTable(kit, root);
	await pause();
	const plain = new THREE.Group();
	buildPlainTop(kit, plain);
	await pause();
	buildFountain(kit, root);
	await buildProps(kit, root, pause);
	await mergeStatic(root, kit, pause);
	// Merged apart, so that a dressing can clear it: a few draws more.
	await mergeStatic(plain, kit, pause);
	root.add(plain);
	await pause();
	// After the merge: the facades are one mesh already.
	const facades = buildFacades(houses, root);
	return { sky, sun: lights.sun, facades, logo, plain, setMood: moodLight(lights, sky) };
}
