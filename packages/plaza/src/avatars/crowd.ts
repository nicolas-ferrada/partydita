// Who is in the plaza and where each one is headed. An avatar's state is a set of goals (where to
// walk or which way it's steered, which way to face, how to hold its arms, whether to sit, and the
// cue a game asks it to show) and the blends that follow them on every frame: setting a goal never
// moves anything at once.
import { blendAt, stepAngle, stepBlend, type Blend, facing as facingToward } from '../blend';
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
 * longest search across the plaza takes about a quarter of a millisecond on a PC, and a slow phone
 * may take ten times that.
 */
const SEARCHES_PER_FRAME = 2;
/** Two standing avatars closer than this, in metres, ease apart. */
export const PERSONAL_SPACE = 0.71;
/** A turn, in radians, that spreads the multiples of it evenly around the circle. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** A walker that has barely moved for this long gives up on its goal, in seconds. */
const STUCK = 1.5;
/** How long a walker idles between strolls, in seconds. */
const IDLE = [1.5, 6.5] as const;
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
	/** Whether it strolls about on its own, as the test build's walkers do. */
	readonly wanders: boolean;
	/** How fast it walks, in metres per second, and how fast its legs cycle at that pace. */
	readonly gait: { readonly speed: number; readonly cadence: number };
	/**
	 * Whether it steps aside for whoever stands too close even while it stands still, as the room's
	 * members do: where the room says one stands still holds a step away, and two told to stand on
	 * one spot would otherwise stay one inside the other.
	 */
	readonly yields?: boolean;
}

/** An avatar's state, which only the crowd changes. */
export interface Avatar {
	/** Its id in the crowd, which it keeps for as long as it's there. */
	readonly id: number;
	readonly design: Design;
	readonly wanders: boolean;
	readonly yields: boolean;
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
	/** Seconds until it strolls somewhere else, if it wanders. */
	idle: number;
	/** How long it has barely moved while walking, in seconds. */
	stuck: number;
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
	/** Whether walkers stroll on their own: never when the player asked for less motion. */
	readonly wander: boolean;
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
	 * Where avatar `id` comes to rest if nothing moves it again: the end of its path, or as far on
	 * as it slides once let go, or where it stands.
	 */
	restsAt(id: number): Point;
	/**
	 * Walks avatar `id` to the free point nearest (x, z), around whatever is in the way, standing
	 * up first if it sits, and returns that point. `onArrive` is called once it gets there, and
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
	/** Turns to face `angle`, in radians, where 0 faces +z. Walking faces where it goes instead. */
	face(id: number, angle: number): void;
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

export function createCrowd({ members, grid, ground, random, wander }: CrowdOptions): Crowd {
	let nextId = 0;
	const create = (m: Member): Avatar => {
		const arms = m.design.arms ?? [ARM.down, ARM.down];
		const nextBlink = between(random, ...BLINKS);
		return {
			id: nextId++,
			design: m.design,
			wanders: m.wanders,
			yields: m.yields ?? false,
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
			idle: between(random, 0, IDLE[1]),
			stuck: 0,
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

	const request = (a: Avatar, goal: Point, onArrive: (() => void) | null): void => {
		a.pending = goal;
		a.onArrive = onArrive;
		if (!queue.includes(a)) queue.push(a);
	};

	const standUp = (a: Avatar): void => {
		a.seat = null;
		a.sit.goal = 0;
	};

	const walkTo = (a: Avatar, x: number, z: number, onArrive: (() => void) | null): Point => {
		if (a.seat) standUp(a);
		const goal = grid.nearestFree(x, z);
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

	const arrive = (a: Avatar): void => {
		a.path = [];
		a.pace = 1;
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
			if (a.path.length === 0) arrive(a);
		}
	};

	const pickStroll = (a: Avatar): void => {
		const { x0, x1, z0, z1 } = grid.bounds;
		for (let tries = 0; tries < 20; tries++) {
			// Mostly nearby, sometimes across the plaza.
			const far = random() < 0.3;
			const x = far ? between(random, x0, x1) : a.x + between(random, -4, 4);
			const z = far ? between(random, z0, z1) : a.z + between(random, -3, 3);
			if (grid.isFree(x, z)) {
				request(a, { x, z }, null);
				return;
			}
		}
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
		const moved = Math.hypot(a.x - a.lastX, a.z - a.lastZ);
		a.lastX = a.x;
		a.lastZ = a.z;
		if (a.steer) {
			steerOn(a, a.steer, dt);
		} else if (isWalking(a)) {
			walk(a, dt);
			if (a.wanders && a.speed.value > a.cruise / 2 && moved < a.cruise * dt * 0.2) a.stuck += dt;
			else a.stuck = 0;
			if (a.stuck > STUCK) {
				a.path = [];
				a.stuck = 0;
			}
		} else {
			a.speed.goal = 0;
			stepBlend(a.speed, RATE.speed, dt);
			if (a.wanders && wander && !a.pending) {
				a.idle -= dt;
				if (a.idle < 0) {
					a.idle = between(random, ...IDLE);
					pickStroll(a);
				}
			}
		}
		// Faster than its usual pace, its legs cycle faster too, rather than glide.
		a.stride += dt * a.cadence * Math.max(0, a.speed.value / a.cruise);
		const walking = isWalking(a) || isSteered(a);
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

	const yields = (a: Avatar): boolean => isWalking(a) || a.steer !== null || a.wanders || a.yields;

	/**
	 * The way `b` steps off `a` when one stands right on the other, which has no way of its own:
	 * one each pair takes from its ids, the same on every frame, so they part rather than stay one
	 * inside the other. Where that way is blocked for whichever of them steps `push` metres, the
	 * opposite one, or else one across it.
	 */
	const wayApart = (a: Avatar, b: Avatar, push: number): readonly [number, number] => {
		const base = (a.id * 31 + b.id) * GOLDEN_ANGLE;
		const steps = (turn: number): boolean => {
			const x = Math.cos(base + turn) * push;
			const z = Math.sin(base + turn) * push;
			return (
				(!yields(a) || grid.isFree(a.x - x, a.z - z)) &&
				(!yields(b) || grid.isFree(b.x + x, b.z + z))
			);
		};
		const turn = [0, Math.PI, Math.PI / 2, -Math.PI / 2].find(steps) ?? 0;
		return [Math.cos(base + turn), Math.sin(base + turn)];
	};

	/** Eases apart any two that stand too close, unless one sits or stands still on purpose. */
	const separate = (dt: number): void => {
		const pull = Math.min(1, dt * 10) * 0.5;
		const movable = (a: Avatar): boolean => !isSeated(a) && a.sit.value < 0.01;
		for (let i = 0; i < avatars.length; i++) {
			const a = avatars[i];
			if (!a || !movable(a)) continue;
			for (let j = i + 1; j < avatars.length; j++) {
				const b = avatars[j];
				if (!b || !movable(b)) continue;
				const dx = b.x - a.x;
				const dz = b.z - a.z;
				const d = Math.hypot(dx, dz);
				if (d >= PERSONAL_SPACE) continue;
				const push = (PERSONAL_SPACE - d) * pull;
				const [ux, uz] = d < 1e-6 ? wayApart(a, b, push) : [dx / d, dz / d];
				if (yields(a) && grid.isFree(a.x - ux * push, a.z - uz * push)) {
					a.x -= ux * push;
					a.z -= uz * push;
				}
				if (yields(b) && grid.isFree(b.x + ux * push, b.z + uz * push)) {
					b.x += ux * push;
					b.z += uz * push;
				}
			}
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
			return a;
		},
		remove(id) {
			const a = byId.get(id);
			if (!a) return;
			byId.delete(id);
			avatars.splice(avatars.indexOf(a), 1);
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
			a.stuck = 0;
			a.seat = seat ?? null;
			a.x = a.lastX = seat ? seat.x : x;
			a.z = a.lastZ = seat ? seat.z : z;
			settle(a.speed, 0);
			settle(a.lean, 0);
			settle(a.sit, seat ? 1 : 0);
			settle(a.height, seat ? seat.height : ground(a.x, a.z));
			if (seat) settle(a.facing, seat.facing);
		},
		setPace(id, pace) {
			avatar(id).pace = pace;
		},
		restsAt(id) {
			const a = avatar(id);
			const end = a.pending ?? a.path[a.path.length - 1];
			if (end) return end;
			if (!a.steer) return { x: a.x, z: a.z };
			// Let go, its speed eases to nothing on a critically damped spring, from rest, which covers
			// twice the speed it had over the spring's rate.
			const k = 2 / RATE.steer;
			return slide(grid, a, a.drift[0].value * k, a.drift[1].value * k);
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
			if (a.seat) standUp(a);
			const k = length > 1 ? 1 / length : 1;
			a.steer = { x: x * k, z: z * k };
		},
		stop(id) {
			const a = avatar(id);
			endSteering(a);
			a.path = [];
			a.pending = null;
			a.onArrive = null;
			// On its way to a seat, it no longer is.
			if (!isSeated(a)) a.seat = null;
		},
		face(id, angle) {
			avatar(id).facing.goal = angle;
		},
		sit(id, seat) {
			const a = avatar(id);
			walkTo(a, seat.x, seat.z, null);
			a.seat = seat;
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
				const start = grid.isFree(a.x, a.z) ? here : grid.nearestFree(a.x, a.z);
				const path = grid.findPath(start, goal);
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
			separate(dt);
		},
	};
}
