// Who is in the plaza and where each one is headed. An avatar's state is a set of goals (where to
// walk or which way it's steered, which way to face, how to hold its arms, whether to sit, and the
// cue a game asks it to show) and the blends that follow them on every frame: setting a goal never
// moves anything at once.
import { centimetres } from '@partydita/protocol';
import { blendAt, stepAngle, stepBlend, type Blend, facing as facingToward } from '../blend';
import type { Along } from '../nav/along';
import type { NavGrid, Point } from '../nav/grid';
import { between, type Random } from '../random';
import { aimAt } from './aim';
import { ARM, type Design } from './design';
import { slide } from './slide';

/** How quickly each blend follows its goal, per second: see stepBlend. */
export const RATE = {
	facing: 12,
	arms: 14,
	lean: 10,
	sit: 9,
	height: 14,
	speed: 9,
	steer: 12,
} as const;

/** A steered avatar let go comes to rest below this speed, in metres per second. */
const AT_REST = 0.01;

/** How far forward an avatar leans while it walks, in radians. */
const WALK_LEAN = 0.07;
/** How high one who stands out rises, in metres: about a fifth of its height. */
export const LIFT = 0.18;
/** Closer than this to whom it points at, in metres, an avatar has no way to point. */
const TOO_CLOSE = 0.05;
/** Within this distance of its goal, in metres, an avatar has arrived. */
const ARRIVED = 0.03;
/** Near its goal, an avatar slows to this many times the distance left, per second. */
const BRAKE = 4;
/**
 * Path searches per frame at most, so a crowd changing plans at once never stalls a frame: the
 * longest search across the plaza takes about a third of a millisecond on a PC, and a phone six
 * times slower about 3 ms.
 */
const SEARCHES_PER_FRAME = 2;
/** Two standing avatars closer than this, in metres, ease apart. */
export const PERSONAL_SPACE = 0.71;
/**
 * Closer than personal space by less than this, in metres, two who stand still stay where they are:
 * a spot stepped aside to is rounded to the centimetre, which may bring it this much closer.
 */
const SPACE_SLACK = 0.01;
/** Closer than this, in metres, one who stands still steps aside. */
const TOO_NEAR = PERSONAL_SPACE - SPACE_SLACK;
/** How many times over one standing still is stepped aside from those before it, at most. */
const STEP_PASSES = 3;
/**
 * How quickly one standing still eases to where it stands, per second of what's left, and the
 * slowest it does, in metres per second, so that it gets there rather than ever nearer.
 */
const STEP_RATE = 5;
const STEP_CREEP = 0.25;
/** A turn, in radians, that spreads the multiples of it evenly around the circle. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/**
 * The turns off a way to step aside that are tried in turn where it's blocked: across it, and only
 * then back through whoever it steps off.
 */
const TURNS = [0, Math.PI / 2, -Math.PI / 2, Math.PI] as const;
/**
 * How many times its pace a walker goes at, at most, to get back where it's led as it sets off from
 * where it stepped aside to: within a second, rather than at once.
 */
const LED_HURRY = 2;
/** How long between blinks, in seconds. */
const BLINKS = [2.5, 6.5] as const;

/** Where a seat is, which way it faces, and how high it holds whoever sits there. */
export interface Seat {
	readonly x: number;
	readonly z: number;
	readonly facing: number;
	readonly height: number;
}

/** How an avatar holds its arms and leans for a moment, as it reacts. */
export interface Gesture {
	/** How far each arm is raised from its side, in radians: as a pose's `arms`. */
	readonly arms: readonly [number, number];
	/** How far it leans forward, in radians: back when negative. */
	readonly lean: number;
}

/** What a game asks an avatar to show while it isn't walking (see Crowd.cue). */
export interface Cue {
	/** The avatar it points at, by id, or null. */
	readonly pointAt: number | null;
	/**
	 * Where it turns to as it stands out, lifted, or null while it doesn't. Read on every frame, so
	 * whoever gives it may move it.
	 */
	readonly standOut: Point | null;
	/** How it holds its arms and leans, or null for as it would. */
	readonly gesture: Gesture | null;
}

export const NO_CUE: Cue = { pointAt: null, standOut: null, gesture: null };

/** One avatar to put in the crowd: its design, where it stands and which way it faces. */
export interface Member {
	readonly design: Design;
	readonly x: number;
	readonly z: number;
	readonly facing: number;
	/**
	 * Whether it's a walker, which goes only where it's led (Crowd.lead): it passes through anyone as
	 * it walks, and standing, steps aside only for another walker, and nobody else for it.
	 */
	readonly wanders: boolean;
	/** How fast it walks, in metres per second, and how fast its legs cycle at that pace. */
	readonly gait: { readonly speed: number; readonly cadence: number };
	/**
	 * Whether, having stepped aside, it stands there from then on, as the local player does, whose
	 * own screen says where they stand. Left out, it goes back to where it was told to stand once
	 * whoever it stepped aside for is gone, as everyone else does, whose spot comes from elsewhere.
	 */
	readonly stays?: boolean;
}

/** An avatar's state, which only the crowd changes. */
export interface Avatar {
	/** Its id in the crowd, which it keeps for as long as it's there. */
	readonly id: number;
	readonly design: Design;
	readonly wanders: boolean;
	readonly stays: boolean;
	/**
	 * Whether it keeps off the tables' seats, as whoever strolls on their own does: a walker always,
	 * and anyone else while it's told to (Crowd.setStrolls).
	 */
	strolls: boolean;
	/** Its place in the order that says who steps aside (Crowd.rank). */
	rank: number;
	/** Where it stands of its own accord, to the centimetre, while it stands still; null as it moves. */
	anchor: Point | null;
	/**
	 * Where it stands, stepped aside from whoever stands too close before it in the order, to the
	 * centimetre: worked out on every frame while it stands, and null as it moves or sits.
	 */
	target: Point | null;
	readonly cruise: number;
	readonly cadence: number;
	/** How many times its usual pace it walks at: more than 1 while it catches up. */
	pace: number;
	x: number;
	z: number;
	readonly height: Blend;
	readonly facing: Blend;
	readonly arms: readonly [Blend, Blend];
	/**
	 * How far each arm, raised, swings forward from straight out, in radians: left, then right. None
	 * but to point.
	 */
	readonly reach: readonly [Blend, Blend];
	readonly lean: Blend;
	/** 0 standing, 1 seated. */
	readonly sit: Blend;
	/** How fast it moves, in metres per second, which its stride keeps up with. */
	readonly speed: Blend;
	/**
	 * Which way it's steered, as a direction on the ground whose length, up to 1, is the share of
	 * its pace: (0, 0) once let go, while it slows to a stop, and null when it isn't steered.
	 */
	steer: Point | null;
	/** Its velocity on the ground while it's steered, along x and z, in metres per second. */
	readonly drift: readonly [Blend, Blend];
	/** Where the walk cycle is, in radians. */
	stride: number;
	/** The waypoints still ahead of it. */
	path: Point[];
	/** A goal waiting for its path. Until then, it goes on along the path it has. */
	pending: Point | null;
	seat: Seat | null;
	onArrive: (() => void) | null;
	/** Where a walker is led, and which way it walks there, or null (Crowd.lead). */
	led: Along | null;
	lastX: number;
	lastZ: number;
	/** When its last blink started, and when the next one will, on the plaza's clock. */
	blinked: number;
	nextBlink: number;
	/** Its own offset in the idle sways, so a crowd doesn't breathe in step. */
	readonly phase: number;
	/** What a game asks it to show while it isn't walking. */
	cue: Cue;
	/** The way it faced before a cue turned it, which it turns back to once none does, or null. */
	turned: number | null;
}

/** A read-only view of an avatar, for whatever follows or draws it. */
export type AvatarView = Readonly<Omit<Avatar, 'path'>> & { readonly path: readonly Point[] };

export interface CrowdOptions {
	readonly members: readonly Member[];
	readonly grid: NavGrid;
	/** The ground's height at (x, z). */
	readonly ground: (x: number, z: number) => number;
	readonly random: Random;
}

export interface Crowd {
	/** Every avatar, in the order they came: those it was created with first. */
	readonly avatars: readonly AvatarView[];
	/** The avatar of `id`, if it's in the crowd. */
	find(id: number): AvatarView | undefined;
	/** Adds an avatar standing where `member` says, and returns it. */
	add(member: Member): AvatarView;
	/** Takes avatar `id` out of the crowd. */
	remove(id: number): void;
	/**
	 * Puts avatar `id` at (x, z) at once, standing still, or seated at `seat` when given, as one who
	 * appears there rather than walks: whatever it was doing stops, and nothing eases.
	 */
	place(id: number, x: number, z: number, seat?: Seat): void;
	/**
	 * Walks avatar `id` at `pace` times its usual pace, to catch up, until it arrives where it's
	 * going or its pace is set again. Its speed eases to the new pace, and its stride keeps up.
	 */
	setPace(id: number, pace: number): void;
	/**
	 * Has avatar `id` keep off the tables' seats from now on, as whoever strolls on their own does,
	 * or no longer: its walks go around them, as around whatever is in the way, but for a seat it
	 * walks to and sits in, and it never stands on one. A walker always does.
	 */
	setStrolls(id: number, strolls: boolean): void;
	/**
	 * Puts avatar `id` at `rank` in the order that says who steps aside, lowest first, as the room's
	 * order does: of two standing still too close, the later one steps aside, the way their ranks
	 * give when they stand on one spot, so that every screen parts them alike. One that moves goes
	 * around whoever stands in its way, unless it heads for a spot within their personal space,
	 * where it walks on, and the two part once both stand. A walker passes through anyone as it walks,
	 * and standing, steps aside only for a walker before it, and nobody else for it. Unranked, an
	 * avatar comes after those ranked, in the order it came.
	 */
	rank(id: number, rank: number): void;
	/**
	 * Where avatar `id` comes to rest if nothing moves it again: the end of its path, or as far on
	 * as it slides once let go, or, standing still, where it stands, stepped aside.
	 */
	restsAt(id: number): Point;
	/**
	 * Stands avatar `id` at (x, z), as one told to stand there from about there: whatever it was
	 * doing stops, it stands up if it sits, and it eases there rather than walk.
	 */
	standAt(id: number, x: number, z: number): void;
	/**
	 * Walks avatar `id` to the free point nearest (x, z), around whatever is in the way, and off the
	 * tables' seats while it strolls, standing up first if it sits, and returns that point. `onArrive` is called once it gets there, and
	 * never if it can't.
	 */
	walkTo(id: number, x: number, z: number, onArrive?: () => void): Point;
	/**
	 * Steers avatar `id` along (x, z), a direction on the ground whose length, up to 1, is the share
	 * of its pace: it speeds up and turns that way, and slides along whatever it walks into. It drops
	 * the path it had, standing up first if it sits. (0, 0) lets it go, and it slows to a stop.
	 */
	steer(id: number, x: number, z: number): void;
	/** Stops where it is, its stride settling rather than freezing. */
	stop(id: number): void;
	/**
	 * Turns to face `angle`, in radians, where 0 faces +z. Walking faces where it goes instead, and
	 * while a cue turns it, it turns that way once none does.
	 */
	face(id: number, angle: number): void;
	/**
	 * Leads walker `id` from the next step on, until it's led again: walking, it's at `along.at`, put
	 * there rather than walking there, so that whoever leads it on every frame says where it is, and
	 * going the way `along` goes, at its pace, its stride keeping up, and facing that way, but where
	 * it stepped aside, it catches up quickly; with no way, it stands at `along.at` of its own accord,
	 * stepped aside from any walker before it in the order (rank). Stopped or put somewhere, it's no
	 * longer led.
	 */
	lead(id: number, along: Along): void;
	/** Walks to `seat` and sits down there, facing the way it faces. */
	sit(id: number, seat: Seat): void;
	/** Stands up from its seat, where it is. */
	stand(id: number): void;
	/**
	 * Gives avatar `id` a cue to show whenever it isn't walking, in place of the one before: it
	 * points at another avatar, stands out, or holds a gesture. Each moves its goals, so the motion
	 * bends from wherever it is. Turned by one, it turns back once none turns it. An avatar not in
	 * the crowd is left alone.
	 */
	cue(id: number, cue: Cue): void;
	/** Moves the crowd on by `dt` seconds, with the plaza's clock at `time`. */
	step(dt: number, time: number): void;
}

/** (x, z) to the centimetre, as the room passes places on. */
const onGrid = (x: number, z: number): Point => ({ x: centimetres(x), z: centimetres(z) });

export function createCrowd({ members, grid, ground, random }: CrowdOptions): Crowd {
	let nextId = 0;
	const create = (m: Member): Avatar => {
		const arms = m.design.arms ?? [ARM.down, ARM.down];
		const nextBlink = between(random, ...BLINKS);
		return {
			id: nextId++,
			design: m.design,
			wanders: m.wanders,
			stays: m.stays ?? false,
			strolls: m.wanders,
			rank: Number.POSITIVE_INFINITY,
			anchor: { x: m.x, z: m.z },
			target: null,
			cruise: m.gait.speed,
			cadence: m.gait.cadence,
			pace: 1,
			x: m.x,
			z: m.z,
			height: blendAt(ground(m.x, m.z)),
			facing: blendAt(m.facing),
			arms: [blendAt(arms[0]), blendAt(arms[1])],
			reach: [blendAt(0), blendAt(0)],
			lean: blendAt(0),
			sit: blendAt(0),
			speed: blendAt(0),
			steer: null,
			drift: [blendAt(0), blendAt(0)],
			stride: 0,
			path: [],
			pending: null,
			seat: null,
			onArrive: null,
			led: null,
			lastX: m.x,
			lastZ: m.z,
			blinked: -1,
			nextBlink,
			phase: between(random, 0, Math.PI * 2),
			cue: NO_CUE,
			turned: null,
		};
	};
	const avatars: Avatar[] = members.map(create);
	const byId = new Map(avatars.map((a) => [a.id, a]));
	const queue: Avatar[] = [];

	/**
	 * Whether `a` comes before `b` in the order that says who steps aside: by rank, then in the order
	 * they came.
	 */
	const before = (a: Avatar, b: Avatar): boolean => {
		if (a.rank !== b.rank) return a.rank < b.rank;
		return a.id < b.id;
	};
	/** Every avatar in that order, sorted again only as it changes. */
	const ranked: Avatar[] = [...avatars];
	const sortRanked = (): void => {
		ranked.sort((a, b) => (before(a, b) ? -1 : 1));
	};
	sortRanked();

	const avatar = (id: number): Avatar => {
		const a = byId.get(id);
		if (!a) throw new Error(`No avatar ${id} in the plaza`);
		return a;
	};

	const isWalking = (a: Avatar): boolean => a.path.length > 0;
	/** Whether it's steered somewhere now, rather than let go or not steered at all. */
	const isSteered = (a: Avatar): boolean =>
		a.steer !== null && (a.steer.x !== 0 || a.steer.z !== 0);
	/** Whether it has reached its seat and sits, or is sitting down there. */
	const isSeated = (a: Avatar): boolean => a.seat !== null && a.sit.goal === 1;
	/** Whether it's led along a way now, rather than led to stand where it is. */
	const isLed = (a: Avatar): boolean => a.led !== null && a.led.way !== null;
	/** Whether it goes anywhere: walking, about to, steered, let go and still sliding, or led on. */
	const isMoving = (a: Avatar): boolean =>
		isWalking(a) || a.pending !== null || a.steer !== null || isLed(a);
	/** The ground it keeps to: off the tables' seats while it strolls, but for the one it sits in. */
	const groundOf = (a: Avatar): NavGrid => (a.strolls && a.seat === null ? grid.strolling : grid);

	/** It stands of its own accord at `at`, as it comes to a stop there. */
	const anchorAt = (a: Avatar, at: Point): void => {
		a.anchor = onGrid(at.x, at.z);
		a.target = null;
	};
	/** It sets off: where it stood no longer holds. */
	const setOff = (a: Avatar): void => {
		a.anchor = null;
		a.target = null;
	};

	const request = (a: Avatar, goal: Point, onArrive: (() => void) | null): void => {
		a.pending = goal;
		a.onArrive = onArrive;
		setOff(a);
		if (!queue.includes(a)) queue.push(a);
	};

	const standUp = (a: Avatar): void => {
		a.seat = null;
		a.sit.goal = 0;
	};

	/** Walks it to the free point nearest (x, z), or to `seat` to sit there, standing up first. */
	const walkTo = (
		a: Avatar,
		x: number,
		z: number,
		onArrive: (() => void) | null,
		seat: Seat | null = null,
	): Point => {
		if (a.seat) standUp(a);
		a.seat = seat;
		const goal = groundOf(a).nearestFree(x, z);
		request(a, goal, onArrive);
		return goal;
	};

	/** Ends its steering at once, as when it stops or takes a path. */
	const endSteering = (a: Avatar): void => {
		a.steer = null;
		for (const d of a.drift) {
			d.value = d.goal = d.velocity = 0;
		}
	};

	/**
	 * Starts steering it, from the way and the speed it was already walking at, so that taking the
	 * keys mid-walk bends its course rather than stopping it.
	 */
	const startSteering = (a: Avatar): void => {
		const next = a.path[0];
		const dx = next ? next.x - a.x : 0;
		const dz = next ? next.z - a.z : 0;
		const distance = Math.hypot(dx, dz);
		const k = distance > 1e-6 ? Math.max(0, a.speed.value) / distance : 0;
		a.drift[0].value = dx * k;
		a.drift[1].value = dz * k;
	};

	/**
	 * Walks the way it's steered, its velocity easing toward the way and pace it's steered at, and
	 * sliding along whatever is in the way. Once let go and slowed down, it's no longer steered.
	 */
	const steerOn = (a: Avatar, steer: Point, dt: number): void => {
		const [vx, vz] = a.drift;
		vx.goal = steer.x * a.cruise * a.pace;
		vz.goal = steer.z * a.cruise * a.pace;
		stepBlend(vx, RATE.steer, dt);
		stepBlend(vz, RATE.steer, dt);
		const to = slide(grid, a, vx.value * dt, vz.value * dt);
		const moved = Math.hypot(to.x - a.x, to.z - a.z);
		a.x = to.x;
		a.z = to.z;
		// The stride keeps to the ground covered: against a wall, it doesn't walk on the spot.
		a.speed.goal = dt > 0 ? moved / dt : 0;
		stepBlend(a.speed, RATE.speed, dt);
		// Turns to where it's steered, not where it slides, so it answers the player at once.
		if (isSteered(a)) a.facing.goal = facingToward(0, 0, steer.x, steer.z);
		else if (Math.hypot(vx.value, vz.value) < AT_REST) endSteering(a);
	};

	/**
	 * Arrives at `goal`: within a step of it, it stands there, and eases the rest of the way as one
	 * standing still does, so that it stands where it was sent to the centimetre.
	 */
	const arrive = (a: Avatar, goal: Point): void => {
		a.path = [];
		a.pace = 1;
		anchorAt(a, goal);
		if (a.seat) {
			a.facing.goal = a.seat.facing;
			a.sit.goal = 1;
		}
		const done = a.onArrive;
		a.onArrive = null;
		done?.();
	};

	/** Walks along the path, slowing down into the last waypoint. */
	const walk = (a: Avatar, dt: number): void => {
		const target = a.path[0];
		if (!target) return;
		const dx = target.x - a.x;
		const dz = target.z - a.z;
		const distance = Math.hypot(dx, dz);
		const last = a.path.length === 1;
		const cruise = a.cruise * a.pace;
		a.speed.goal = last ? Math.min(cruise, BRAKE * distance) : cruise;
		stepBlend(a.speed, RATE.speed, dt);
		const move = Math.min(distance, Math.max(0, a.speed.value) * dt);
		// Faces where it goes, unless it's nearly there and the direction is mere rounding.
		if (distance > 0.05) a.facing.goal = facingToward(0, 0, dx, dz);
		// A corner is turned on the corner itself: only the segments between waypoints were checked
		// free, and setting off for the next one from short of a corner can cut into an obstacle.
		// Only the goal itself is reached within a margin.
		const reached = last ? distance - move < ARRIVED : move >= distance;
		if (move >= distance) {
			a.x = target.x;
			a.z = target.z;
		} else if (distance > 1e-6) {
			a.x += (dx / distance) * move;
			a.z += (dz / distance) * move;
		}
		if (reached) {
			a.path.shift();
			if (a.path.length === 0) arrive(a, target);
		}
	};

	/**
	 * Moves it as it's led: walking, where it's led, at its pace, its stride keeping up, facing the
	 * way it's led, and caught up quickly from a step aside rather than put there at once; or
	 * standing there of its own accord, as `stand` then steps it aside.
	 */
	const leadOn = (a: Avatar, { at, way }: Along, dt: number): void => {
		a.speed.goal = way ? a.cruise : 0;
		stepBlend(a.speed, RATE.speed, dt);
		if (!way) {
			const { anchor } = a;
			if (!anchor || anchor.x !== centimetres(at.x) || anchor.z !== centimetres(at.z))
				anchorAt(a, at);
			return;
		}
		a.facing.goal = facingToward(0, 0, way.x, way.z);
		const gap = Math.hypot(at.x - a.x, at.z - a.z);
		const reach = a.cruise * LED_HURRY * dt;
		if (gap <= reach) {
			a.x = at.x;
			a.z = at.z;
			return;
		}
		// Never through what stands in the way, however thin: it slides along it.
		const to = slide(groundOf(a), a, ((at.x - a.x) * reach) / gap, ((at.z - a.z) * reach) / gap);
		a.x = to.x;
		a.z = to.z;
	};

	/**
	 * Turns it as its cue asks, from the way it faced before: toward whom it points, its arm raised
	 * on their side, or to where it stands out. Once no cue turns it, it turns back.
	 */
	const turnFor = (a: Avatar): void => {
		const { pointAt, standOut } = a.cue;
		const target = pointAt === null ? undefined : byId.get(pointAt);
		const aimed =
			target !== undefined && target !== a && Math.hypot(target.x - a.x, target.z - a.z) > TOO_CLOSE
				? target
				: undefined;
		if (!aimed && !standOut) {
			if (a.turned !== null) a.facing.goal = a.turned;
			a.turned = null;
			return;
		}
		a.turned ??= a.facing.goal;
		if (aimed) {
			const aim = aimAt(a, a.turned, aimed);
			a.facing.goal = aim.facing;
			a.arms[aim.arm].goal = ARM.point;
			a.reach[aim.arm].goal = aim.reach;
		} else if (standOut) {
			a.facing.goal = facingToward(a.x, a.z, standOut.x, standOut.z);
		}
	};

	const step = (a: Avatar, dt: number, time: number): void => {
		a.lastX = a.x;
		a.lastZ = a.z;
		if (a.steer) {
			steerOn(a, a.steer, dt);
		} else if (a.led) {
			leadOn(a, a.led, dt);
		} else if (isWalking(a)) {
			walk(a, dt);
		} else {
			a.speed.goal = 0;
			stepBlend(a.speed, RATE.speed, dt);
		}
		// Come to a stop, as from a slide or a walk given up, it stands where it is.
		if (isMoving(a)) {
			if (a.anchor) setOff(a);
		} else {
			a.anchor ??= onGrid(a.x, a.z);
		}
		// Faster than its usual pace, its legs cycle faster too, rather than glide.
		a.stride += dt * a.cadence * Math.max(0, a.speed.value / a.cruise);
		const walking = isWalking(a) || isSteered(a) || isLed(a);
		const { gesture, standOut } = a.cue;
		// Seated, at a table among others, both arms rest at its sides, whatever its design holds.
		const rest =
			gesture?.arms ??
			(isSeated(a) ? [ARM.seated, ARM.seated] : (a.design.arms ?? [ARM.down, ARM.down]));
		a.arms[0].goal = walking ? ARM.down : rest[0];
		a.arms[1].goal = walking ? ARM.down : rest[1];
		a.reach[0].goal = 0;
		a.reach[1].goal = 0;
		a.lean.goal = walking ? WALK_LEAN : (gesture?.lean ?? 0);
		const lift = !walking && standOut ? LIFT : 0;
		a.height.goal = (a.seat && isSeated(a) ? a.seat.height : ground(a.x, a.z)) + lift;
		// Walking faces where it goes, and a cue turns it again once it stops.
		if (walking) a.turned = null;
		else turnFor(a);
		stepAngle(a.facing, RATE.facing, dt);
		for (const arm of a.arms) stepBlend(arm, RATE.arms, dt);
		for (const reach of a.reach) stepBlend(reach, RATE.arms, dt);
		stepBlend(a.lean, RATE.lean, dt);
		stepBlend(a.sit, RATE.sit, dt);
		stepBlend(a.height, RATE.height, dt);
		if (time >= a.nextBlink) {
			a.blinked = a.nextBlink;
			a.nextBlink = time + between(random, ...BLINKS);
		}
	};

	/** Whether it can be stepped aside at all: not while it sits, nor sitting down or getting up. */
	const movable = (a: Avatar): boolean => !isSeated(a) && a.sit.value < 0.01;

	/**
	 * The way, as an angle on the ground, that the later of two on one spot steps off the earlier,
	 * which has no way of its own: one each pair takes from their places in the order, or unranked
	 * from their ids, the same on every frame, and ranked, on every screen.
	 */
	const wayOff = (first: Avatar, then: Avatar): number => {
		const key = (a: Avatar): number => (Number.isFinite(a.rank) ? a.rank : a.id);
		return (key(first) * 31 + key(then)) * GOLDEN_ANGLE;
	};

	/**
	 * Whether `a` steps off `b` as one of them moves: whoever moves, unless it walks to a spot within
	 * the other's personal space, where it walks on, and the two part once they stand.
	 */
	const stepsOff = (a: Avatar, b: Avatar): boolean => {
		if (!isMoving(a)) return false;
		const end = a.path[a.path.length - 1];
		return end === undefined || Math.hypot(end.x - b.x, end.z - b.z) >= PERSONAL_SPACE;
	};

	/**
	 * The way `b` steps off `a` when one is right on the other: the way their places give, where
	 * whichever of them steps `push` metres can, or else the opposite one, or one across it.
	 */
	const wayApart = (
		a: Avatar,
		b: Avatar,
		push: number,
		aSteps: boolean,
		bSteps: boolean,
	): readonly [number, number] => {
		const base = before(a, b) ? wayOff(a, b) : wayOff(b, a) + Math.PI;
		const steps = (turn: number): boolean => {
			const x = Math.cos(base + turn) * push;
			const z = Math.sin(base + turn) * push;
			return (
				(!aSteps || groundOf(a).isFree(a.x - x, a.z - z)) &&
				(!bSteps || groundOf(b).isFree(b.x + x, b.z + z))
			);
		};
		const turn = TURNS.find(steps) ?? 0;
		return [Math.cos(base + turn), Math.sin(base + turn)];
	};

	/** The way it goes on the ground, of any length: to its next waypoint, or as it's steered. */
	const travel = (a: Avatar): readonly [number, number] => {
		const next = a.path[0];
		return next ? [next.x - a.x, next.z - a.z] : [a.drift[0].value, a.drift[1].value];
	};

	/**
	 * Steps `a` `push` metres along (ux, uz), off whoever is too close, and with `around`, off one
	 * who stands still, as far again across, the way it goes: it goes around them rather than stall
	 * against them, as it would walking right at them.
	 */
	const stepAway = (a: Avatar, ux: number, uz: number, push: number, around: boolean): void => {
		let x = ux * push;
		let z = uz * push;
		if (around) {
			const [tx, tz] = travel(a);
			const side = uz * tx - ux * tz > 0 ? -1 : 1;
			x -= uz * side * push;
			z += ux * side * push;
		}
		if (!groundOf(a).isFree(a.x + x, a.z + z)) return;
		a.x += x;
		a.z += z;
	};

	/**
	 * Eases apart any two too close of which one moves, each that steps off the other: whoever moves
	 * goes around whoever stands. Those who stand still are left to `stand`. A walker passes through
	 * anyone, and anyone through it: where it is as it walks is where it's led. Two who both move, one
	 * of them on its way to a seat, pass through each other too: head-on, as two who trade sides of a
	 * table walk, each would push the other back for good, and neither would ever sit.
	 */
	const makeWay = (dt: number): void => {
		const pull = Math.min(1, dt * 10) * 0.5;
		for (let i = 0; i < avatars.length; i++) {
			const a = avatars[i];
			if (!a || a.wanders || !movable(a)) continue;
			for (let j = i + 1; j < avatars.length; j++) {
				const b = avatars[j];
				if (!b || b.wanders || !movable(b) || (!isMoving(a) && !isMoving(b))) continue;
				if (isMoving(a) && isMoving(b) && (a.seat !== null || b.seat !== null)) continue;
				const dx = b.x - a.x;
				const dz = b.z - a.z;
				// Squared first: most pairs stand far apart, and a root on every one shows on a phone.
				const d2 = dx * dx + dz * dz;
				if (d2 >= PERSONAL_SPACE * PERSONAL_SPACE) continue;
				const d = Math.sqrt(d2);
				const push = (PERSONAL_SPACE - d) * pull;
				const aSteps = stepsOff(a, b);
				const bSteps = stepsOff(b, a);
				const [ux, uz] = d < 1e-6 ? wayApart(a, b, push, aSteps, bSteps) : [dx / d, dz / d];
				if (aSteps) stepAway(a, -ux, -uz, push, !isMoving(b));
				if (bSteps) stepAway(b, ux, uz, push, !isMoving(a));
			}
		}
	};

	/**
	 * Whether the straight way from `from` to `to` crosses no blocked cell of `ground`, but for the
	 * blocked ground it sets off from, as one standing by a seat at a table does.
	 */
	const routeFree = (ground: NavGrid, from: Point, to: Point): boolean => {
		if (ground.isFree(from.x, from.z)) return ground.lineFree(from, to);
		const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / (ground.cell / 2));
		for (let k = 1; k <= steps; k++) {
			const out = {
				x: from.x + ((to.x - from.x) * k) / steps,
				z: from.z + ((to.z - from.z) * k) / steps,
			};
			if (ground.isFree(out.x, out.z)) return ground.lineFree(out, to);
		}
		return false;
	};

	/**
	 * The spot, to the centimetre, personal space away from `at`, where `first` stands, that `then`
	 * steps to from `from`: along `way`, or on one spot with it, along the way their places give.
	 * Where that spot, or the straight way there, is blocked, however thinly, one across it, and else
	 * the opposite way. Null when every one is.
	 */
	const stepOff = (
		first: Avatar,
		then: Avatar,
		at: Point,
		from: Point,
		way: readonly [number, number] | null,
	): Point | null => {
		const base = way === null ? wayOff(first, then) : Math.atan2(way[1], way[0]);
		for (const turn of TURNS) {
			const spot = onGrid(
				at.x + Math.cos(base + turn) * PERSONAL_SPACE,
				at.z + Math.sin(base + turn) * PERSONAL_SPACE,
			);
			if (routeFree(groundOf(then), from, spot)) return spot;
		}
		return null;
	};

	/**
	 * Eases one who stands still on to `to`: by a share of what's left, and never slower than a creep.
	 * It never steps from free ground into a blocked cell on the way, sliding along whatever is
	 * there, but to a spot itself on blocked ground, as by a seat at a table.
	 */
	const easeTo = (a: Avatar, to: Point, dt: number): void => {
		const dx = to.x - a.x;
		const dz = to.z - a.z;
		const gap = Math.hypot(dx, dz);
		if (gap > 0) {
			const move = Math.max(gap * Math.min(1, dt * STEP_RATE), STEP_CREEP * dt);
			let next: Point =
				move >= gap ? to : { x: a.x + (dx / gap) * move, z: a.z + (dz / gap) * move };
			const ground = groundOf(a);
			if (ground.isFree(a.x, a.z) && ground.isFree(to.x, to.z) && !ground.lineFree(a, next))
				next = slide(ground, a, next.x - a.x, next.z - a.z);
			a.x = next.x;
			a.z = next.z;
			return;
		}
		// There, one who stays stands where it stepped aside to of its own accord from now on.
		if (a.stays && a.anchor !== to) a.anchor = to;
	};

	/**
	 * Where each one standing still stands, and eases to: where it stands of its own accord, stepped
	 * aside from each one before it in the order who stands too close, by as little as takes it out of
	 * their personal space. Worked out from where each one stands of its own accord, never from how it
	 * got there, so that every screen works out the same spots from the same places, however their
	 * frames fell. Walkers step aside only for walkers, and nobody else for one: every screen has
	 * them stand in the same places, but where each screen's player stands is its own.
	 */
	const stand = (dt: number): void => {
		for (let i = 0; i < ranked.length; i++) {
			const a = ranked[i];
			if (!a) continue;
			const { anchor } = a;
			if (!anchor || !movable(a)) {
				a.target = null;
				continue;
			}
			let x = anchor.x;
			let z = anchor.z;
			for (let pass = 0; pass < STEP_PASSES; pass++) {
				let stepped = false;
				for (let j = 0; j < i; j++) {
					const b = ranked[j];
					const at = b?.target;
					if (!b || !at || b.wanders !== a.wanders) continue;
					const dx = x - at.x;
					const dz = z - at.z;
					const d2 = dx * dx + dz * dz;
					if (d2 >= TOO_NEAR * TOO_NEAR) continue;
					const d = Math.sqrt(d2);
					const spot = stepOff(b, a, at, { x, z }, d < 1e-6 ? null : [dx / d, dz / d]);
					if (!spot) continue;
					x = spot.x;
					z = spot.z;
					stepped = true;
				}
				if (!stepped) break;
			}
			const was = a.target;
			if (!was || was.x !== x || was.z !== z)
				a.target = x === anchor.x && z === anchor.z ? anchor : { x, z };
			const target = a.target;
			if (target) easeTo(a, target, dt);
		}
	};

	const settle = (b: Blend, value: number): void => {
		b.value = b.goal = value;
		b.velocity = 0;
	};

	return {
		avatars,
		find: (id) => byId.get(id),
		add(member) {
			const a = create(member);
			avatars.push(a);
			byId.set(a.id, a);
			ranked.push(a);
			sortRanked();
			return a;
		},
		remove(id) {
			const a = byId.get(id);
			if (!a) return;
			byId.delete(id);
			avatars.splice(avatars.indexOf(a), 1);
			ranked.splice(ranked.indexOf(a), 1);
			const queued = queue.indexOf(a);
			if (queued >= 0) queue.splice(queued, 1);
		},
		place(id, x, z, seat) {
			const a = avatar(id);
			endSteering(a);
			a.path = [];
			a.pending = null;
			a.onArrive = null;
			a.pace = 1;
			a.led = null;
			a.seat = seat ?? null;
			a.x = a.lastX = seat ? seat.x : x;
			a.z = a.lastZ = seat ? seat.z : z;
			settle(a.speed, 0);
			settle(a.lean, 0);
			settle(a.sit, seat ? 1 : 0);
			settle(a.height, seat ? seat.height : ground(a.x, a.z));
			if (seat) settle(a.facing, seat.facing);
			anchorAt(a, a);
		},
		setPace(id, pace) {
			avatar(id).pace = pace;
		},
		setStrolls(id, strolls) {
			avatar(id).strolls = strolls;
		},
		rank(id, rank) {
			const a = byId.get(id);
			if (!a || a.rank === rank) return;
			a.rank = rank;
			sortRanked();
		},
		restsAt(id) {
			const a = avatar(id);
			const end = a.pending ?? a.path[a.path.length - 1];
			if (end) return end;
			if (!a.steer) return a.target ?? a.anchor ?? onGrid(a.x, a.z);
			// Let go, its speed eases to nothing on a critically damped spring, from rest, which covers
			// twice the speed it had over the spring's rate.
			const k = 2 / RATE.steer;
			return slide(grid, a, a.drift[0].value * k, a.drift[1].value * k);
		},
		standAt(id, x, z) {
			const a = avatar(id);
			endSteering(a);
			a.path = [];
			a.pending = null;
			a.onArrive = null;
			a.pace = 1;
			if (a.seat) standUp(a);
			anchorAt(a, { x, z });
		},
		walkTo(id, x, z, onArrive) {
			return walkTo(avatar(id), x, z, onArrive ?? null);
		},
		steer(id, x, z) {
			const a = avatar(id);
			const length = Math.hypot(x, z);
			if (!(length > 0)) {
				// Let go: it slows to a stop, if it was steered at all.
				if (a.steer) a.steer = { x: 0, z: 0 };
				return;
			}
			if (!a.steer) startSteering(a);
			a.path = [];
			a.pending = null;
			a.onArrive = null;
			setOff(a);
			if (a.seat) standUp(a);
			const k = length > 1 ? 1 / length : 1;
			a.steer = { x: x * k, z: z * k };
		},
		stop(id) {
			const a = avatar(id);
			const moving = isMoving(a);
			endSteering(a);
			a.path = [];
			a.pending = null;
			a.onArrive = null;
			a.led = null;
			// On its way to a seat, it no longer is.
			if (!isSeated(a)) a.seat = null;
			// Standing still already, it stands where it did.
			if (moving || !a.anchor) anchorAt(a, a);
		},
		face(id, angle) {
			const a = avatar(id);
			// Turned by a cue, the way it faced before is the one it faces of its own accord.
			if (a.turned === null) a.facing.goal = angle;
			else a.turned = angle;
		},
		lead(id, along) {
			avatar(id).led = along;
		},
		sit(id, seat) {
			walkTo(avatar(id), seat.x, seat.z, null, seat);
		},
		stand(id) {
			standUp(avatar(id));
		},
		cue(id, cue) {
			const a = byId.get(id);
			if (a) a.cue = cue;
		},
		step(dt, time) {
			for (let k = 0; k < SEARCHES_PER_FRAME; k++) {
				const a = queue.shift();
				if (!a) break;
				const goal = a.pending;
				if (!goal) continue;
				a.pending = null;
				// A seat may stand closer to its table than walking keeps: the last step goes in, and
				// the first step from there goes out to the nearest free ground.
				const here = { x: a.x, z: a.z };
				const ground = groundOf(a);
				const start = ground.isFree(a.x, a.z) ? here : ground.nearestFree(a.x, a.z);
				const path = ground.findPath(start, goal);
				if (path.length > 0 && start !== here) path.unshift(start);
				if (path.length > 0 && a.seat && (goal.x !== a.seat.x || goal.z !== a.seat.z))
					path.push(a.seat);
				a.path = path;
				if (path.length > 0) {
					// Let go and still slowing down, it walks on along the path from where it got to.
					endSteering(a);
				} else {
					// Nowhere to go: it stays standing where it is.
					a.onArrive = null;
					a.seat = null;
					a.pace = 1;
				}
			}
			for (const a of avatars) step(a, dt, time);
			makeWay(dt);
			stand(dt);
		},
	};
}
