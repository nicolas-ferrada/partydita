// The plaza's world: the sky, the light, the ground, the houses, the tables, the stage and every
// prop, built once and then merged into a few draw calls.
import type * as THREE from 'three';
import { placed } from './kit/shapes';
import { PROPS, type Prop } from './layout';
import { mergeStatic } from './merge';
import { buildBackRows } from './props/backRows';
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
	/** The low sun, which casts the plaza's one shadow. */
	readonly sun: THREE.DirectionalLight;
	/** The houses' facades, from the facade atlas. */
	readonly facades: THREE.Texture;
	readonly logo: SignLogo;
	readonly impostorLight: ImpostorLight;
}

/** A prop from the layout, built by its kind. */
function buildProp(kit: SceneKit, prop: Prop): THREE.Group {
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

function buildProps(kit: SceneKit, root: THREE.Object3D): void {
	for (const prop of PROPS) placed(root, buildProp(kit, prop), prop.at.x, prop.at.z);
}

export function buildWorld(kit: SceneKit, scene: THREE.Scene, root: THREE.Object3D): World {
	const sky = buildSky(kit);
	scene.add(sky.mesh);
	const sun = buildLight(scene, root);
	buildGround(kit, root);
	buildSkyline(root);
	const houses = buildHouses(kit, root);
	const logo = buildStage(kit, root);
	const impostorLight = buildImpostor(kit, root);
	buildTutti(kit, root);
	buildTrivia(kit, root);
	buildTwentyOne(kit, root);
	buildBackRows(kit, root);
	buildFountain(kit, root);
	buildProps(kit, root);
	mergeStatic(root, kit);
	// After the merge: the facades are one mesh already.
	const facades = buildFacades(houses, root);
	return { sky, sun, facades, logo, impostorLight };
}
