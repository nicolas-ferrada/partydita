// The plaza's world: the sky, the light, the ground, the houses, the tables, the stage and every
// prop, built once and then merged into a few draw calls.
import type * as THREE from 'three';
import { P } from './kit/palette';
import { placed } from './kit/shapes';
import { mergeStatic } from './merge';
import { buildBench } from './props/bench';
import { buildFountain } from './props/fountain';
import { buildImpostor } from './props/impostor';
import type { ImpostorLight } from './props/impostorLamp';
import { buildLampPost } from './props/lampPost';
import { buildMast } from './props/mast';
import { buildPot } from './props/pot';
import { buildStage } from './props/stage';
import type { SignLogo } from './props/stageSign';
import { buildPalm, buildTree } from './props/trees';
import { buildTrivia } from './props/trivia';
import { buildTutti } from './props/tutti';
import { buildTwentyOne } from './props/twentyOne';
import type { SceneKit } from './sceneKit';
import { buildFacades } from './world/facades';
import { buildGround } from './world/ground';
import { buildHouses } from './world/houses';
import { buildLight } from './world/light';
import { buildSky, type Sky } from './world/sky';
import { buildSkyline } from './world/skyline';

/** The built world, and the textures it fills in after the first frame. */
export interface World {
	readonly sky: Sky;
	/** The houses' facades, from the facade atlas. */
	readonly facades: THREE.Texture;
	readonly logo: SignLogo;
	readonly impostorLight: ImpostorLight;
}

function buildProps(kit: SceneKit, root: THREE.Object3D): void {
	placed(root, buildBench(kit), -8.4, 1.2);
	placed(root, buildBench(kit), 4.7, 1.3);
	placed(root, buildLampPost(kit), -7.3, -0.9);
	placed(root, buildPot(kit, 'flowers', P.pink), -3.0, -5.6);
	placed(root, buildPot(kit, 'flowers', P.yellow), 0.0, -5.6);
	placed(root, buildPot(kit, 'cactus', P.pink), -8.7, -5.7);
	placed(root, buildPot(kit, 'bush'), 2.95, -5.7);
	placed(root, buildTree(kit, 1.15, P.orange), -9.7, 6.7);
	placed(root, buildPalm(kit, 1.15), 7.2, 6.5);
	placed(root, buildPalm(kit, 1.0), 9.7, -6.6);
	placed(root, buildTree(kit, 1.0), 13.2, -3.6);
	placed(root, buildTree(kit, 1.1, P.pink), 13.0, 3.4);
	placed(root, buildTree(kit, 0.95), -12.6, 9.6);
	placed(root, buildPalm(kit, 1.05), 4.6, 9.4);
	placed(root, buildMast(kit), -7.7, 5.6);
	placed(root, buildMast(kit), 9.5, 5.6);
}

export function buildWorld(kit: SceneKit, scene: THREE.Scene, root: THREE.Object3D): World {
	const sky = buildSky(kit);
	scene.add(sky.mesh);
	buildLight(scene, root);
	buildGround(kit, root);
	buildSkyline(root);
	const houses = buildHouses(kit, root);
	const logo = buildStage(kit, root);
	const impostorLight = buildImpostor(kit, root);
	buildTutti(kit, root);
	buildTrivia(kit, root);
	buildTwentyOne(kit, root);
	buildFountain(kit, root);
	buildProps(kit, root);
	mergeStatic(root, kit);
	// After the merge: the facades are one mesh already.
	const facades = buildFacades(houses, root);
	return { sky, facades, logo, impostorLight };
}
