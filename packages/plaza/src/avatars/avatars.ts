// The plaza's avatars: the local player's, the room's members' and the test build's walkers, from
// their designs to the meshes on screen, moved on with every frame.
import type * as THREE from 'three';
import { blendAt, stepBlend, type Blend } from '../blend';
import { FOUNTAIN } from '../layout';
import type { NavGrid, Point } from '../nav/grid';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { between, createRandom, type Random } from '../random';
import type { SceneKit } from '../sceneKit';
import { BODY_RADIUS } from './body';
import { createCrowd, type AvatarView, type Crowd, type Member } from './crowd';
import { PLAYER, walkerDesigns, type Design, type Mood } from './design';
import { detailFor, type Detail } from './detail';
import { createAvatarMeshes } from './meshes';
import { poseAt, restPose, type Pose } from './pose';

/** The local player's avatar: always the crowd's first. */
export const LOCAL_PLAYER = 0;

/**
 * Where the local player stands when the plaza opens: before the fountain, facing the camera, and
 * far enough in for the overview to show it whole on a wide screen.
 */
export const PLAYER_START = { x: FOUNTAIN.x, z: 2.0, facing: 0 } as const;

/** The player strides out, and so do the room's members, who are players; walkers stroll. */
export const PLAYER_GAIT = { speed: 2.6, cadence: 13 } as const;
const WALKER_GAIT = { speed: 1.15, cadence: 9 } as const;

/** Any fixed number: the walkers' looks, places and strolls replay the same in every plaza. */
const SEED = 37;

/** How much of the idle life stays when the player asked for less motion. */
const REDUCED_IDLE = 0.35;

/** Walkers start this far apart at least, in metres, so none has to step aside at first. */
const START_SPACING = 0.8;

/**
 * How quickly an avatar grows in as it appears, or shrinks away as it leaves, per second: see
 * stepBlend. Nearly all the way in about a quarter of a second.
 */
const POP_RATE = 15;

/**
 * Smaller than this share of its size, a leaving avatar is gone. A growing one is drawn from this
 * size up: never at none, which would leave its ink line nothing to follow.
 */
const GONE = 0.02;

/** The order avatars are drawn in, which the quality's most avatars keeps to: the player first. */
const RANK = { player: 0, member: 1, walker: 2 } as const;

export interface Avatars {
	readonly crowd: Crowd;
	/** The walkable ground the crowd walks. */
	readonly grid: NavGrid;
	/** Which set of parts the avatars are drawn with. */
	readonly detail: Detail;
	/**
	 * Picks the parts' detail for how big the closest avatar looks from `camera`, on a canvas
	 * `height` CSS pixels tall. Called when the framing changes, never in between.
	 */
	frame(camera: THREE.PerspectiveCamera, height: number): void;
	/**
	 * Draws `count` avatars at most: the local player always, then the room's members in the order
	 * they joined, then the walkers.
	 */
	drawAtMost(count: number): void;
	/**
	 * Adds a room member's avatar in `design`, standing at (x, z) at the player's pace, unseen
	 * until it appears. Returns its id in the crowd.
	 */
	join(design: Design, x: number, z: number): number;
	/** Shrinks avatar `id` away where it is, then takes it out of the plaza. */
	leave(id: number): void;
	/** Grows avatar `id` in where it stands, as one who appears there rather than walks. */
	appear(id: number): void;
	/** Dims avatar `id`, as one who's away, or brings it back. */
	dim(id: number, dimmed: boolean): void;
	/**
	 * Gives each of avatars `ids` `mood` in place of its own, or with null its own back, from the
	 * next frame on: only its face changes. A new look keeps the mood it was given.
	 */
	feel(ids: readonly number[], mood: Mood | null): void;
	/**
	 * Draws avatar `id` in `design` from the next frame on, where it is and as it moves: only its
	 * colors and what it wears change.
	 */
	redress(id: number, design: Design): void;
	/** Whether avatar `id` is drawn: there, and among the most avatars the quality draws. */
	drawn(id: number): boolean;
	/** Calls `compile` with every part shown: see AvatarMeshes.whileAllShown. */
	whileAllShown(compile: () => void): void;
}

/** One avatar as it's drawn. */
interface Entry {
	readonly avatar: AvatarView;
	readonly rank: number;
	design: Design;
	/** A mood in place of its design's, for a moment, or null. */
	mood: Mood | null;
	dimmed: boolean;
	readonly pose: Pose;
	/** How much of it shows, from 0 to 1, as it appears or leaves. */
	readonly presence: Blend;
	leaving: boolean;
}

/** Whether two designs draw the same. */
const sameLook = (a: Design, b: Design): boolean =>
	a.color === b.color &&
	a.accessory === b.accessory &&
	a.accent === b.accent &&
	a.mood === b.mood &&
	a.look === b.look;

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
	const meshes = createAvatarMeshes(kit, 'far');
	parent.add(meshes.group);

	const entryOf = (avatar: AvatarView, rank: number): Entry => ({
		avatar,
		rank,
		design: avatar.design,
		mood: null,
		dimmed: false,
		pose: restPose(),
		presence: blendAt(1),
		leaving: false,
	});
	// In the order they're drawn: by rank, and within one, in the order they came.
	const order: Entry[] = crowd.avatars.map((a) =>
		entryOf(a, a.id === LOCAL_PLAYER ? RANK.player : RANK.walker),
	);
	let poses: Pose[] = [];
	let limit = Number.POSITIVE_INFINITY;
	/** Gives the meshes who's drawn now, after anyone came, went or changed. */
	const reassign = (): void => {
		meshes.assign(
			order.map((e) => ({
				design: e.mood === null ? e.design : { ...e.design, mood: e.mood },
				dimmed: e.dimmed,
			})),
		);
		poses = order.map((e) => e.pose);
	};
	const entry = (id: number): Entry | undefined => order.find((e) => e.avatar.id === id);

	const idle = kit.reducedMotion ? REDUCED_IDLE : 1;
	const place = (time: number): void => {
		for (const e of order) {
			poseAt(e.avatar, time, idle, e.pose);
			e.pose.scale = Math.min(1, Math.max(GONE, e.presence.value));
		}
		meshes.update(poses);
	};
	/** Grows and shrinks those appearing and leaving, and takes out those gone. */
	const pop = (dt: number): void => {
		let gone = false;
		for (const e of order) {
			stepBlend(e.presence, POP_RATE, dt);
			if (e.leaving && e.presence.value < GONE) gone = true;
		}
		if (!gone) return;
		for (let i = order.length - 1; i >= 0; i--) {
			const e = order[i];
			if (!e?.leaving || e.presence.value >= GONE) continue;
			order.splice(i, 1);
			crowd.remove(e.avatar.id);
		}
		reassign();
	};
	reassign();
	place(0);
	// Not only for show: it moves the player too, so it runs whatever the motion preference.
	kit.onFrame((dt, time) => {
		crowd.step(dt, time);
		pop(dt);
		place(time);
	});

	return {
		crowd,
		grid,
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
			limit = Math.max(LOCAL_PLAYER + 1, count);
			meshes.drawFirst(limit);
		},
		join(design, x, z) {
			const avatar = crowd.add({
				design,
				x,
				z,
				facing: 0,
				wanders: false,
				yields: true,
				gait: PLAYER_GAIT,
			});
			const joined = entryOf(avatar, RANK.member);
			joined.presence.value = joined.presence.goal = 0;
			const after = order.findIndex((e) => e.rank > RANK.member);
			order.splice(after < 0 ? order.length : after, 0, joined);
			reassign();
			return avatar.id;
		},
		leave(id) {
			const e = entry(id);
			if (!e || e.leaving) return;
			e.leaving = true;
			crowd.stop(id);
			e.presence.goal = 0;
			// What moves only for show stays still: it's gone at once.
			if (kit.reducedMotion) e.presence.value = 0;
		},
		appear(id) {
			const e = entry(id);
			if (!e || e.leaving) return;
			e.presence.goal = 1;
			e.presence.value = kit.reducedMotion ? 1 : 0;
			e.presence.velocity = 0;
		},
		dim(id, dimmed) {
			const e = entry(id);
			if (!e || e.dimmed === dimmed) return;
			e.dimmed = dimmed;
			reassign();
		},
		feel(ids, mood) {
			let changed = false;
			for (const id of ids) {
				const e = entry(id);
				if (!e || e.mood === mood) continue;
				e.mood = mood;
				changed = true;
			}
			if (changed) reassign();
		},
		redress(id, design) {
			const e = entry(id);
			if (!e || sameLook(e.design, design)) return;
			// The crowd keeps the design it was given, for the arms it rests: a character changes
			// none of that.
			e.design = design;
			reassign();
		},
		drawn(id) {
			const i = order.findIndex((e) => e.avatar.id === id);
			return i >= 0 && i < limit && !order[i]?.leaving;
		},
		whileAllShown(compile) {
			meshes.whileAllShown(compile);
		},
	};
}
