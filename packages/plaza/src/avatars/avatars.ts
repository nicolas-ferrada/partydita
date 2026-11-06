// The plaza's avatars: the local player's, and the test build's walkers if it asks for them, from
// their designs to the meshes on screen, moved on with every frame.
import type * as THREE from 'three';
import { FOUNTAIN } from '../layout';
import type { NavGrid, Point } from '../nav/grid';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { between, createRandom, type Random } from '../random';
import type { SceneKit } from '../sceneKit';
import { BODY_RADIUS } from './body';
import { createCrowd, type Crowd, type Member } from './crowd';
import { PLAYER, walkerDesigns } from './design';
import { detailFor, type Detail } from './detail';
import { createAvatarMeshes } from './meshes';
import { poseAt, restPose } from './pose';

/** The local player's avatar: always the crowd's first. */
export const LOCAL_PLAYER = 0;

/**
 * Where the local player stands when the plaza opens: before the fountain, facing the camera, and
 * far enough in for the overview to show it whole on a wide screen.
 */
export const PLAYER_START = { x: FOUNTAIN.x, z: 2.0, facing: 0 } as const;

/** The player strides out; walkers stroll. */
const PLAYER_GAIT = { speed: 2.6, cadence: 13 } as const;
const WALKER_GAIT = { speed: 1.15, cadence: 9 } as const;

/** Any fixed number: the walkers' looks, places and strolls replay the same in every plaza. */
const SEED = 37;

/** How much of the idle life stays when the player asked for less motion. */
const REDUCED_IDLE = 0.35;

/** Walkers start this far apart at least, in metres, so none has to step aside at first. */
const START_SPACING = 0.8;

export interface Avatars {
	readonly crowd: Crowd;
	/** Which set of parts the avatars are drawn with. */
	readonly detail: Detail;
	/**
	 * Picks the parts' detail for how big the closest avatar looks from `camera`, on a canvas
	 * `height` CSS pixels tall. Called when the framing changes, never in between.
	 */
	frame(camera: THREE.PerspectiveCamera, height: number): void;
	/** Draws `count` avatars at most, in the crowd's order: the local player's always. */
	drawAtMost(count: number): void;
}

/** A free spot for a walker, apart from those `taken`, or failing that any free one. */
function startSpot(grid: NavGrid, random: Random, taken: readonly Point[]): Point {
	const { x0, x1, z0, z1 } = grid.bounds;
	let free: Point | null = null;
	for (let tries = 0; tries < 50; tries++) {
		const spot = { x: between(random, x0, x1), z: between(random, z0, z1) };
		if (!grid.isFree(spot.x, spot.z)) continue;
		free ??= spot;
		if (taken.every((t) => Math.hypot(t.x - spot.x, t.z - spot.z) >= START_SPACING)) return spot;
	}
	return free ?? grid.nearestFree((x0 + x1) / 2, (z0 + z1) / 2);
}

/** Builds the avatars into `parent`: the local player, and `walkers` strolling about. */
export function buildAvatars(
	kit: Pick<SceneKit, 'materials' | 'outline' | 'onFrame' | 'reducedMotion'>,
	parent: THREE.Object3D,
	walkers: number,
): Avatars {
	const random = createRandom(SEED);
	const grid = createPlazaGrid();
	const members: Member[] = [
		{ design: PLAYER, ...PLAYER_START, wanders: false, gait: PLAYER_GAIT },
	];
	for (const design of walkerDesigns(walkers, random)) {
		const spot = startSpot(grid, random, members);
		const facing = between(random, -Math.PI, Math.PI);
		members.push({ design, ...spot, facing, wanders: true, gait: WALKER_GAIT });
	}
	const crowd = createCrowd({
		members,
		grid,
		ground: groundHeight,
		random,
		wander: !kit.reducedMotion,
	});
	const meshes = createAvatarMeshes(
		kit,
		members.map((m) => m.design),
		'far',
	);
	parent.add(meshes.group);

	const poses = members.map(restPose);
	const idle = kit.reducedMotion ? REDUCED_IDLE : 1;
	const place = (time: number): void => {
		crowd.avatars.forEach((avatar, i) => {
			const pose = poses[i];
			if (pose) poseAt(avatar, time, idle, pose);
		});
		meshes.update(poses);
	};
	place(0);
	// Not only for show: it moves the player too, so it runs whatever the motion preference.
	kit.onFrame((dt, time) => {
		crowd.step(dt, time);
		place(time);
	});

	return {
		crowd,
		get detail() {
			return meshes.detail;
		},
		frame(camera, height) {
			const { x, y, z } = camera.position;
			let closest = Infinity;
			for (const a of crowd.avatars) {
				const d = Math.hypot(a.x - x, a.height.value + BODY_RADIUS - y, a.z - z);
				closest = Math.min(closest, d);
			}
			meshes.setDetail(detailFor(closest, camera.fov, height));
		},
		drawAtMost(count) {
			meshes.drawFirst(Math.max(LOCAL_PLAYER + 1, count));
		},
	};
}
