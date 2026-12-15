// The plaza's avatars: the local player's, the room's members' and the walkers, who give way to the
// members, from their designs to the meshes on screen, moved on with every frame.
import type * as THREE from 'three';
import { blendAt, facing as facingToward, stepBlend, type Blend } from '../blend';
import { TABLE } from '../layout';
import type { NavGrid, Obstacle, Point } from '../nav/grid';
import { createPlazaGrid, groundHeight } from '../nav/walkable';
import { createRandom } from '../random';
import type { SceneKit } from '../sceneKit';
import { BODY_RADIUS } from './body';
import { createCrowd, type AvatarView, type Crowd, type Member } from './crowd';
import { PLAYER, sameWear, walkerDesigns, type Design, type Mood } from './design';
import { detailFor, type Detail } from './detail';
import { PLAYER_GAIT, WALKER_GAIT } from './gait';
import { GESTURE_SECONDS, gestureMood, gesturePose, type GestureName } from './gestures';
import { strolling, walkerPool } from './giveWay';
import { createAvatarMeshes } from './meshes';
import { poseAt, restPose, type Pose } from './pose';
import { createWalkerStroll, walkerSeed, type WalkerStroll } from './walkerStroll';

/** The local player's avatar: always the crowd's first. */
export const LOCAL_PLAYER = 0;

/**
 * Where the local player stands when the plaza opens: before the table's open side, facing the
 * camera, and far enough in for the overview to show it whole on a wide screen.
 */
export const PLAYER_START = { x: TABLE.centre.x, z: 3.2, facing: 0 } as const;

/**
 * Any fixed number: the looks of the walkers past the cast's own come from it, the same in every
 * plaza, and so do when each avatar blinks and how it sways, which a screen's frames soon set apart
 * from another's. Where the walkers are doesn't: each strolls where its place in the cast and the
 * clock every screen shares put it (walkerStroll.ts).
 */
const SEED = 37;

/** How much of the idle life stays when the player asked for less motion. */
const REDUCED_IDLE = 0.35;

/**
 * Further on than this from where its stroll had it on the frame before, in metres, a walker
 * appears where it has it now rather than move there: as the plaza draws again after standing still,
 * hidden, or as the clock it strolls on becomes the room's. Within it, as after a frame that took
 * long, it's moved on as far.
 */
const JUMP = 1;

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

/**
 * The order avatars are drawn in, which the quality's most avatars keeps to: the player first, then
 * the members, then the walkers, each a rank of its own from `walker` on, in their designs' order.
 */
const RANK = { player: 0, member: 1, walker: 2 } as const;

/**
 * What a stunt draws over an avatar for a moment (`stunts/`): the face it makes over any other,
 * whether soot darkens it, whether something it puts there covers what it wears on its head, and how
 * it moves over its own pose, on every frame.
 */
export interface Overlay {
	/** The face it makes meanwhile, over a reaction's and a gesture's, or null for theirs or its own. */
	readonly mood: Mood | null;
	readonly sooty: boolean;
	/** Whether what it wears on its head is hidden, under what the stunt puts over it. */
	readonly bare: boolean;
	/** Writes its moves over `pose`, the avatar's own on this frame, its gesture's included. */
	pose(pose: Pose): void;
}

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
	 * until it appears, and a walker gives way to them, unless they `spareWalkers`, as a room's bots
	 * do: then the walkers stay as they are, none skipped for wearing their look. Returns its id in
	 * the crowd.
	 */
	join(design: Design, x: number, z: number, spareWalkers?: boolean): number;
	/**
	 * Shrinks avatar `id` away where it is, then takes it out of the plaza: a member's, and a walker
	 * comes back in their place.
	 */
	leave(id: number): void;
	/** Grows avatar `id` in where it stands, as one who appears there rather than walks. */
	appear(id: number): void;
	/** Dims avatar `id`, as one who's away, or brings it back. */
	dim(id: number, dimmed: boolean): void;
	/**
	 * Shrinks avatar `id` away where it is, as one in the way of the camera in close on the player,
	 * or with false grows it back: it goes on walking meanwhile, and isn't drawn while it's away.
	 */
	setAside(id: number, aside: boolean): void;
	/**
	 * Gives each of avatars `ids` `mood` in place of its own, or with null its own back, from the
	 * next frame on: only its face changes. A new look keeps the mood it was given.
	 */
	feel(ids: readonly number[], mood: Mood | null): void;
	/**
	 * Plays `gesture` on avatar `id` for a moment, over its own pose, with the gesture's face unless
	 * a mood it was given shows: a new one takes over from one under way. With less motion, it holds
	 * the gesture's shape still.
	 */
	gesture(id: number, gesture: GestureName): void;
	/** Ends every gesture under way, as the plaza stops. */
	endGestures(): void;
	/**
	 * Draws avatar `id` with `over` on top of its own pose and look from the next frame on, in place of
	 * the one before, or with null, as itself again.
	 */
	overlay(id: number, over: Overlay | null): void;
	/** Avatar `id`'s pose as drawn on the last frame, if it's there. */
	poseOf(id: number): Readonly<Pose> | undefined;
	/**
	 * Draws avatar `id` in `design` from the next frame on, where it is and as it moves: only its
	 * colors and what it wears change. A walker who wears it gives way, the next one taking its place,
	 * unless it's a member who spares the walkers (join).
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
	/** The gesture it plays, and how far in it is, in seconds, or null. */
	gesture: { readonly name: GestureName; age: number } | null;
	/** A stunt drawn over it, or null. */
	overlay: Overlay | null;
	dimmed: boolean;
	readonly pose: Pose;
	/** How much of it shows, from 0 to 1, as it appears or leaves. */
	readonly presence: Blend;
	leaving: boolean;
	/** How much of it the close-up on the player sets aside, from 0 to 1 (setAside). */
	readonly aside: Blend;
	/** Whether the walkers stay as they are for it, as for a room's bot (join). */
	readonly sparesWalkers: boolean;
}

/** Whether two designs draw the same. */
const sameLook = (a: Design, b: Design): boolean =>
	sameWear(a, b) && a.mood === b.mood && a.look === b.look;

/** A walker strolling the plaza: how it's drawn, its stroll, and where that had it last. */
interface Walker {
	readonly entry: Entry;
	readonly stroll: WalkerStroll;
	was: Point;
}

/**
 * Builds the avatars into `parent`: the local player, and `walkers` strolling about, each on its
 * stroll (walkerStroll.ts) on `now`, a clock in milliseconds that every screen in the room shares,
 * so that each draws them in the same place; none of them on `ground` either, besides the plaza's
 * own obstacles, as a season's pieces take it. They pass through whoever is in their way, nobody
 * steps aside for them, and standing, they step aside only for one another, so that nothing a
 * screen holds of its own moves them; with less motion, each stands where its stroll had it as it
 * came. One walker gives way to each member who joins, but a bot (join), and comes back as they
 * leave, and none wears what the player or such a member wears (giveWay.ts): one who gives way
 * shrinks away where it is, and one who comes back grows in where its stroll has it. While `wait`
 * says so, as while the player is on their way into a room, none comes yet: from the first frame
 * it doesn't, they come, as many as the members there leave, grown in where their strolls have
 * them, and never wait again.
 */
export function buildAvatars(
	kit: Pick<SceneKit, 'materials' | 'outline' | 'onFrame' | 'reducedMotion'>,
	parent: THREE.Object3D,
	walkers: number,
	now: () => number,
	ground: readonly Obstacle[] = [],
	wait: () => boolean = () => false,
): Avatars {
	const random = createRandom(SEED);
	const grid = createPlazaGrid();
	grid.setExtra(ground);
	const cast = walkerDesigns(walkerPool(walkers), random);
	const player: Member = {
		design: PLAYER,
		...PLAYER_START,
		wanders: false,
		gait: PLAYER_GAIT,
		stays: true,
	};
	const crowd = createCrowd({ members: [player], grid, ground: groundHeight, random });
	const meshes = createAvatarMeshes(kit, 'far');
	parent.add(meshes.group);

	const entryOf = (avatar: AvatarView, rank: number, sparesWalkers = false): Entry => ({
		avatar,
		rank,
		design: avatar.design,
		mood: null,
		gesture: null,
		overlay: null,
		dimmed: false,
		pose: restPose(),
		presence: blendAt(1),
		leaving: false,
		aside: blendAt(0),
		sparesWalkers,
	});
	// In the order they're drawn: by rank, and within one, in the order they came.
	const order: Entry[] = crowd.avatars.map((a) => entryOf(a, RANK.player));
	const insert = (e: Entry): void => {
		const after = order.findIndex((o) => o.rank > e.rank);
		order.splice(after < 0 ? order.length : after, 0, e);
	};
	/** Each walker of the cast while it strolls the plaza, by its place in the cast. */
	const strollers = new Map<number, Walker>();
	/** Whether the walkers still wait to come (`wait`). */
	let waiting = wait();
	let poses: Pose[] = [];
	let limit = Number.POSITIVE_INFINITY;
	/**
	 * Whether it's drawn: not once it's all the way aside, where the smallest it's drawn would still
	 * leave a dot of its ink line, which is as thick however small what it outlines.
	 */
	const shows = (e: Entry): boolean => e.aside.goal === 0 || e.aside.value < 1;
	/** Gives the meshes who's drawn now, after anyone came, went, changed, or went aside or back. */
	const reassign = (): void => {
		const drawnNow = order.filter(shows);
		meshes.assign(
			drawnNow.map((e) => {
				// A stunt's face shows over a mood it was given, which shows over its gesture's.
				const mood =
					e.overlay?.mood ?? e.mood ?? (e.gesture === null ? null : gestureMood(e.gesture.name));
				const worn = e.overlay?.bare ? { ...e.design, accessory: null } : e.design;
				return {
					design: mood === null ? worn : { ...worn, mood },
					dimmed: e.dimmed,
					sooty: e.overlay?.sooty === true,
				};
			}),
		);
		poses = drawnNow.map((e) => e.pose);
	};
	const entry = (id: number): Entry | undefined => order.find((e) => e.avatar.id === id);
	/** Grows `e` in where it stands, as one who appears there rather than walks. */
	const grow = (e: Entry): void => {
		e.presence.goal = 1;
		e.presence.value = kit.reducedMotion ? 1 : 0;
		e.presence.velocity = 0;
	};
	/** Shrinks `e` away where it is, then takes it out of the plaza, once it's gone (pop). */
	const send = (e: Entry): void => {
		e.leaving = true;
		crowd.stop(e.avatar.id);
		e.presence.goal = 0;
		// What moves only for show stays still: it's gone at once.
		if (kit.reducedMotion) e.presence.value = 0;
	};
	/**
	 * Sends away the walkers who give way to the player and the members there now, and brings back
	 * those who no longer do, grown in, or with `atOnce`, there already: none while they wait. Says
	 * whether any came.
	 */
	const giveWay = (atOnce = false): boolean => {
		if (waiting) return false;
		const here = order.filter((e) => e.rank < RANK.walker && !e.leaving && !e.sparesWalkers);
		const worn = here.map((e) => e.design);
		const strolls = strolling(cast, walkers, here.length - 1, worn);
		let came = false;
		cast.forEach((design, i) => {
			const was = strollers.get(i);
			if (strolls[i] === (was !== undefined)) return;
			if (was) {
				strollers.delete(i);
				send(was.entry);
				return;
			}
			const stroll = createWalkerStroll(walkerSeed(i), grid.strolling);
			const { at, way } = stroll.where(now());
			const avatar = crowd.add({
				design,
				...at,
				facing: way ? facingToward(0, 0, way.x, way.z) : 0,
				wanders: true,
				gait: WALKER_GAIT,
			});
			// Of two walkers standing too close, the later in the cast steps aside, on every screen.
			crowd.rank(avatar.id, i);
			const walker = entryOf(avatar, RANK.walker + i);
			if (!atOnce) grow(walker);
			insert(walker);
			strollers.set(i, { entry: walker, stroll, was: at });
			came = true;
		});
		return came;
	};
	/**
	 * Leads each walker on its stroll to where it has it now: putting it there at once, and growing it
	 * in, where that's further on than a walker goes in a frame.
	 */
	const leadWalkers = (): void => {
		if (strollers.size === 0) return;
		const time = now();
		for (const walker of strollers.values()) {
			const along = walker.stroll.where(time);
			const { at } = along;
			const { id } = walker.entry.avatar;
			if (Math.hypot(at.x - walker.was.x, at.z - walker.was.z) > JUMP) {
				crowd.place(id, at.x, at.z);
				grow(walker.entry);
			}
			walker.was = at;
			crowd.lead(id, along);
		}
	};

	const idle = kit.reducedMotion ? REDUCED_IDLE : 1;
	const place = (time: number): void => {
		for (const e of order) {
			poseAt(e.avatar, time, idle, e.pose);
			if (e.gesture) {
				const { name, age } = e.gesture;
				gesturePose(name, age, kit.reducedMotion, e.pose, e.avatar.sit.value);
			}
			e.overlay?.pose(e.pose);
			e.pose.scale = Math.min(1, Math.max(GONE, e.presence.value * (1 - e.aside.value)));
		}
		meshes.update(poses);
	};
	/**
	 * Grows and shrinks those appearing and leaving, and those set aside and back, takes out those
	 * gone, and draws no more those all the way aside; and ages the gestures, ending those played.
	 */
	const pop = (dt: number): void => {
		let gone = false;
		let away = false;
		let ended = false;
		for (const e of order) {
			if (e.gesture) {
				e.gesture.age += dt;
				if (e.gesture.age >= GESTURE_SECONDS) {
					e.gesture = null;
					ended = true;
				}
			}
			stepBlend(e.presence, POP_RATE, dt);
			if (e.leaving && e.presence.value < GONE) gone = true;
			const { aside } = e;
			if (aside.value === aside.goal) continue;
			stepBlend(aside, POP_RATE, dt);
			if (Math.abs(aside.value - aside.goal) < GONE) {
				aside.value = aside.goal;
				aside.velocity = 0;
				away ||= aside.goal === 1;
			}
		}
		for (let i = order.length - 1; gone && i >= 0; i--) {
			const e = order[i];
			if (!e?.leaving || e.presence.value >= GONE) continue;
			order.splice(i, 1);
			crowd.remove(e.avatar.id);
		}
		if (gone || away || ended) reassign();
	};
	giveWay(true);
	reassign();
	place(0);
	// Not only for show: it moves the player too, so it runs whatever the motion preference. The
	// walkers' strolls are only for show: with less motion, they stand still.
	kit.onFrame((dt, time) => {
		// Read on the frame rather than as it changes, so that the walkers come once the members a
		// room came with have joined, whichever was told first.
		if (waiting && !wait()) {
			waiting = false;
			if (giveWay()) reassign();
		}
		if (!kit.reducedMotion) leadWalkers();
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
		join(design, x, z, spareWalkers = false) {
			const avatar = crowd.add({
				design,
				x,
				z,
				facing: 0,
				wanders: false,
				gait: PLAYER_GAIT,
			});
			const joined = entryOf(avatar, RANK.member, spareWalkers);
			joined.presence.value = joined.presence.goal = 0;
			insert(joined);
			giveWay();
			reassign();
			return avatar.id;
		},
		leave(id) {
			const e = entry(id);
			if (!e || e.leaving) return;
			send(e);
			if (giveWay()) reassign();
		},
		appear(id) {
			const e = entry(id);
			if (!e || e.leaving) return;
			grow(e);
		},
		setAside(id, aside) {
			const e = entry(id);
			const goal = aside ? 1 : 0;
			if (!e || id === LOCAL_PLAYER || e.aside.goal === goal) return;
			const was = shows(e);
			e.aside.goal = goal;
			// What moves only for show stays still: it goes and comes back at once.
			if (kit.reducedMotion) {
				e.aside.value = goal;
				e.aside.velocity = 0;
			}
			if (shows(e) !== was) reassign();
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
		gesture(id, gesture) {
			const e = entry(id);
			if (!e || e.leaving) return;
			const was = e.gesture?.name;
			e.gesture = { name: gesture, age: 0 };
			if (was !== gesture) reassign();
		},
		endGestures() {
			let ended = false;
			for (const e of order) {
				if (e.gesture === null) continue;
				e.gesture = null;
				ended = true;
			}
			if (ended) reassign();
		},
		overlay(id, over) {
			const e = entry(id);
			if (!e) return;
			const was = e.overlay;
			e.overlay = over;
			if (was?.mood !== over?.mood || was?.sooty !== over?.sooty || was?.bare !== over?.bare)
				reassign();
		},
		poseOf(id) {
			return entry(id)?.pose;
		},
		redress(id, design) {
			const e = entry(id);
			if (!e || sameLook(e.design, design)) return;
			// The crowd keeps the design it was given, for the arms it rests: a character changes
			// none of that.
			e.design = design;
			giveWay();
			reassign();
		},
		drawn(id) {
			// Counted in the order the meshes draw, the one `reassign` gives them, without whoever is
			// all the way aside: one set aside makes room under the limit for the next.
			const drawnNow = order.filter(shows);
			const i = drawnNow.findIndex((e) => e.avatar.id === id);
			const e = drawnNow[i];
			return i >= 0 && i < limit && !e?.leaving && e?.aside.goal === 0;
		},
		whileAllShown(compile) {
			meshes.whileAllShown(compile);
		},
	};
}
