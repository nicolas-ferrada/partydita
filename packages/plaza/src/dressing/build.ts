// A dressing built in the plaza from its data: each prop placed where it stands, its few apart from
// the rest, each part merged into a few draws as the plaza's static props are; shown on the table,
// fit to a tier, and freed again, all but what the rest of the plaza shares with it.
import * as THREE from 'three';
import type { Seat } from '../avatars/crowd';
import { disposeApart } from '../dispose';
import { isHull } from '../kit/marks';
import { mergeStatic } from '../merge';
import { createRetess } from '../retess';
import type { SceneKit, Ticker } from '../sceneKit';
import type { Built, DressingTier } from './dresser';
import { PLAIN, placesOf, type Dressing } from './dressing';

export interface DressedTable extends Built {
	/** The props the lowest tier keeps. */
	readonly few: THREE.Group;
	/** The others. */
	readonly rest: THREE.Group;
	/** Their ink outlines, which a tier without them hides. */
	readonly hulls: readonly THREE.Object3D[];
}

/**
 * Builds `dressing` at the table whose seats are `seats`, awaiting `pause` between its props and
 * its draws, where the page may take a turn.
 */
export async function buildDressing(
	dressing: Dressing,
	kit: SceneKit,
	seats: readonly Seat[],
	pause: () => Promise<void>,
): Promise<DressedTable> {
	const tickers: Ticker[] = [];
	// Its own re-tessellation, which remembers what it rebuilt only for as long as the dressing is
	// on, and its own frames, which play only while it's on.
	const own: SceneKit = {
		...kit,
		retess: createRetess(),
		onFrame: (ticker) => tickers.push(ticker),
	};
	const few = new THREE.Group();
	const rest = new THREE.Group();
	for (const prop of dressing.props) {
		await pause();
		for (const { x, y, z, turn, seat } of placesOf(prop.place, seats)) {
			const object = prop.build(own, seat);
			object.position.set(x, y + object.position.y, z);
			object.rotation.y += turn;
			(prop.few ? few : rest).add(object);
		}
	}
	await mergeStatic(few, own, pause);
	await mergeStatic(rest, own, pause);
	const hulls: THREE.Object3D[] = [];
	for (const part of [few, rest])
		part.traverse((object) => {
			if (isHull(object)) hulls.push(object);
		});
	return { few, rest, hulls, tickers, mood: dressing.mood ?? PLAIN };
}

/** Shows a built dressing in `parent`. */
export function showDressing(dressed: DressedTable, parent: THREE.Object3D): void {
	parent.add(dressed.few, dressed.rest);
}

/** Draws a built dressing as `tier` says: its few props alone on the lowest, and its outlines. */
export function fitDressing(dressed: DressedTable, tier: DressingTier): void {
	dressed.rest.visible = tier.dressing === 'whole';
	for (const hull of dressed.hulls) hull.visible = tier.outlines;
}

/**
 * Takes a built dressing out of the plaza, if it's there, and frees what it holds that nothing else
 * in `scene` does, such as the shared materials and textures it drew with.
 */
export function dropDressing(dressed: DressedTable, scene: THREE.Object3D): void {
	const part = new THREE.Group();
	part.add(dressed.few, dressed.rest);
	disposeApart(part, scene);
}
