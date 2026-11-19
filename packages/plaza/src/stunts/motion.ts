// How each stunt moves a character, worked out without Three.js: as functions of the time since it
// started, over the character's own pose, from it and back to it, so that nothing snaps and the
// character ends where the room has it, seated where it sat. It's made of the arcs, springs and
// squash the plaza moves by elsewhere, no physics: it looks physical and plays the same on every
// screen. With less motion, each is a still pose for its time.
import { TIP_PIVOT } from '../avatars/body';
import { ARM, type Mood } from '../avatars/design';
import type { Pose } from '../avatars/pose';
import { facing as facingToward, wrapAngle } from '../blend';
import { closeUpSees } from '../camera/closeUp';
import { BASIN, FOUNTAIN } from '../layout';
import type { Point } from '../nav/grid';
import type { LaunchSpot, StuntMove } from './list';
import { alongRoute, headingAlong, routeLength } from './route';

const TAU = Math.PI * 2;

/** A point on the plaza, in metres: x and z on the ground, y up. */
export interface Spot3 {
	readonly x: number;
	readonly y: number;
	readonly z: number;
}

/** Where a character is, with its height, and the way it faces, in radians: 0 faces +z. */
export interface Place extends Spot3 {
	readonly facing: number;
}

/** Where a stunt plays: from where, and back to where. */
export interface StuntPlace {
	/** Where the character was as the stunt started, which a launch flies from. */
	readonly from: Place;
	/** Where its own pose has it now, which the stunt brings it back to. */
	readonly now: Place;
	/** The ground's height under where it is now. */
	readonly ground: number;
	/**
	 * The way it faces to face the close-up's camera, which looks at it from that side, as its own
	 * pose faces (0 faces +z), if it's at a table: a launch lands on that side of the fountain and
	 * faces that way there. Left out, it lands on the side it flies from and turns back toward it.
	 */
	readonly shownTo?: number | null;
	/**
	 * A launch's way back on foot, from the fountain's rim to where it was, if one was found: else
	 * it hops back.
	 */
	readonly back?: RunBack | null;
}

/**
 * A launch's way back on foot: the plaza's own path from the fountain's rim, where it lands or
 * climbs out, to where it was (`routeBack`), and how long it takes to run, in seconds at the stunt's
 * own pace (`runTime`).
 */
export interface RunBack {
	readonly route: readonly Point[];
	readonly time: number;
}

/**
 * What a stunt does to a character at one moment, over its own pose: each move added to its own,
 * and its arms eased toward the stunt's as far as `arming` says, each its own way.
 */
export interface StuntPose {
	/** How far from where its own pose has it, in metres, on the plaza. */
	x: number;
	y: number;
	z: number;
	/** How far it turns from the way it faces, in radians. */
	turn: number;
	/** How far the whole of it tips over about its middle, back when negative (`Pose.tip`). */
	tip: number;
	/** How far it leans forward, and rolls to its side, over its own, in radians. */
	lean: number;
	roll: number;
	/** How far it's squashed, stretched when negative (`Pose.squash`). */
	squash: number;
	/** How far what it wears on its head jumps up off it, in metres. */
	hat: number;
	/** How far each foot kicks forward, in metres: left, then right. */
	readonly feet: [number, number];
	/** How the stunt holds its arms, raised from its sides, in radians: left, then right. */
	readonly arms: [number, number];
	/** How far each arm it holds swings forward, in radians, as `Pose.reach`: left, then right. */
	readonly reach: [number, number];
	/** How far each arm goes from its own toward the stunt's, from 0 to 1. */
	readonly arming: [number, number];
	/** How open its eyes are at most, from 0 to 1. */
	eyes: number;
}

export const restStunt = (): StuntPose => ({
	x: 0,
	y: 0,
	z: 0,
	turn: 0,
	tip: 0,
	lean: 0,
	roll: 0,
	squash: 0,
	hat: 0,
	feet: [0, 0],
	arms: [0, 0],
	reach: [0, 0],
	arming: [0, 0],
	eyes: 1,
});

/** Back to rest, to be written anew. */
function clear(out: StuntPose): StuntPose {
	out.x = out.y = out.z = 0;
	out.turn = out.tip = out.lean = out.roll = out.squash = out.hat = 0;
	out.feet[0] = out.feet[1] = 0;
	out.arms[0] = out.arms[1] = 0;
	out.reach[0] = out.reach[1] = 0;
	out.arming[0] = out.arming[1] = 0;
	out.eyes = 1;
	return out;
}

/** The sounds the stunts make, by name. */
export const STUNT_SOUNDS = [
	'whoosh',
	'splash',
	'thud',
	'zap',
	'whistle',
	'boing',
	'splat',
	'chirp',
	'rustle',
	'fall',
	'bonk',
	'crack',
] as const;
export type StuntSound = (typeof STUNT_SOUNDS)[number];

/** A sound a stunt makes, and when, in seconds from its start. */
export interface Beat {
	readonly at: number;
	readonly sound: StuntSound;
}

/**
 * A launch's times, in seconds: it sits a beat, wide-eyed, as the camera comes in on it; sinks into
 * its pouf as the spring under it winds, and the spring pops out and throws it; it flies; into the
 * water, it bobs there, climbs onto the rim and shakes off like a wet dog; onto the rim, it stands
 * there, arms up. Then it runs back on foot (`RUN`), or where no way back is found, hops back; and
 * settles where it was.
 */
export const LAUNCH = {
	wait: 0.85,
	press: 0.15,
	pop: 0.12,
	fly: 0.8,
	bob: 0.4,
	climb: 0.3,
	shake: 0.45,
	tada: 0.75,
	back: 0.65,
	settle: 0.2,
} as const;

/**
 * The spring under the pouf, in metres: how far into the pouf it sinks them as it winds, and how
 * far over where they sat it throws them before they fly: well over the table's top, which hides
 * the pouf from the camera in close on them.
 */
export const SPRING = { press: 0.06, reach: 0.9 } as const;

/**
 * The run back, faster than anyone walks: its speed, in metres a second at its own pace; how much
 * of it a moment shows, in seconds, as it sets off; how long each step is, and how far before where
 * it was it hops up there, in metres; and the least it takes, in seconds, however little time is
 * left.
 */
export const RUN = { speed: 4.2, shown: 0.35, stride: 0.5, up: 0.5, least: 0.4 } as const;

/**
 * How far from the fountain's middle a launch into it lands, in metres: between the column in its
 * middle and its rim, clear of the upper basin over it.
 */
const SPLASH_OUT = 0.95;
/** How far from the fountain's middle a launch onto its rim lands, in metres: on its middle. */
const RIM_OUT = (BASIN.inner + BASIN.outer) / 2;
/** How deep in the water it lands, in metres under the water: its middle and below hidden. */
const SINK = 0.45;
/**
 * How far round the fountain from the side the close-up looks from a launch lands at most, in
 * radians: its middle stays behind them as the camera looks, so that nothing of it comes before them.
 */
const SHOWN_SIDE = (70 * Math.PI) / 180;
/**
 * How long a launch takes to turn back the way it came once it lands on the rim, in seconds, or at a
 * table, to the close-up's camera before it lands.
 */
const TURN_THERE = 0.3;

/**
 * Being blown back's times, in seconds: it falls back off where it was onto the ground, lies there
 * with its legs up, climbs back, and settles.
 */
export const BLOWN = { fall: 0.4, lie: 1.1, rise: 0.7, settle: 0.2 } as const;
/** How far back it lands, in metres, and how far over it lies there, in radians. */
const BLOWN_BACK = 0.6;
const LYING = -1.95;

/** Being scorched's times, in seconds: its jolt, its hat's jump, and the whole. */
export const SCORCHED = { jolt: 0.3, shock: 0.6, hat: 0.8, length: 2.4, recover: 0.3 } as const;

/**
 * Floating's times, in seconds: the balloon grows in its hand, it rises, drifts, comes back down,
 * and lands.
 */
export const FLOATED = { grow: 0.3, rise: 1, drift: 0.9, sink: 0.8, land: 0.2 } as const;
/** How high it floats, in metres, and how far it drifts to its sides. */
const FLOAT_HIGH = 1.5;
const FLOAT_DRIFT = 0.28;

/** Being dizzy's length, in seconds, and how quickly its wobble eases in and out. */
export const DIZZY = { length: 2.4, in: 0.2, out: 0.5 } as const;

/**
 * A pie in the face's times, in seconds: it flies at them; its plate stuck on their face, they stand
 * frozen a beat; it slides down their face; they stand deadpan in the cream, blinking, as it drops
 * off; they shake the cream off; and settle.
 */
export const PIE = {
	fly: 0.36,
	stick: 0.55,
	slide: 0.3,
	deadpan: 0.6,
	shake: 0.45,
	settle: 0.14,
} as const;

/**
 * When a pie in the face gets going, in seconds from its start: it hits, its plate slides down,
 * drops off, they shake the cream off, settle, and it's over.
 */
export const PIE_AT = {
	hit: PIE.fly,
	slide: PIE.fly + PIE.stick,
	drop: PIE.fly + PIE.stick + PIE.slide,
	shake: PIE.fly + PIE.stick + PIE.slide + PIE.deadpan,
	settle: PIE.fly + PIE.stick + PIE.slide + PIE.deadpan + PIE.shake,
	end: PIE.fly + PIE.stick + PIE.slide + PIE.deadpan + PIE.shake + PIE.settle,
} as const;

/**
 * Being alone with the crickets' times, in seconds: the spotlight drops on them and they start,
 * wide-eyed (`start`); they shrink into their seat (`shrink`); a cricket chirps at each of
 * `chirps`; a tumbleweed rolls past before them from `roll`, for `rolling`; and from `rise` they
 * come back up as the spotlight closes on them, by the whole's `length`.
 */
export const CRICKETS = {
	start: 0.3,
	shrink: 0.35,
	chirps: [0.35, 1.0, 1.65],
	roll: 0.5,
	rolling: 1.45,
	rise: 2.0,
	length: 2.4,
} as const;

/**
 * How far one alone with the crickets shrinks: how far it sinks, in metres, how far it's squashed,
 * how far it hunches forward and glances to each side, in radians, and how open its eyes stay.
 */
const SHRINK = { sink: 0.07, squash: 0.14, hunch: 0.14, glance: 0.3, eyes: 0.72 } as const;

/**
 * A watermelon on the head's times, in seconds: it falls on them from over their head, as they look
 * up (`fall`); it hits, and splits a moment later (`crack`); they're squashed into their seat
 * (`squashed`), then pop back up wearing half of it as a helmet (`pop`); they sit deadpan in it,
 * and it goes as the stunt ends (`off`), by the whole's `length`.
 */
export const WATERMELON = {
	fall: 0.5,
	crack: 0.06,
	squashed: 0.4,
	pop: 0.3,
	off: 0.35,
	length: 2.4,
} as const;

/**
 * When a watermelon on the head gets going, in seconds from its start: they look up, it hits, it
 * splits, they pop back up, they sit wearing it, and it goes.
 */
export const WATERMELON_AT = {
	look: WATERMELON.fall * 0.45,
	hit: WATERMELON.fall,
	split: WATERMELON.fall + WATERMELON.crack,
	up: WATERMELON.fall + WATERMELON.crack + WATERMELON.squashed,
	worn: WATERMELON.fall + WATERMELON.crack + WATERMELON.squashed + WATERMELON.pop,
	off: WATERMELON.length - WATERMELON.off,
} as const;

/**
 * How a watermelon squashes them: how far, how far it sinks them into their seat, in metres, and
 * how open their eyes are, squashed and then deadpan in it.
 */
const MELON_SQUASH = { squash: 0.36, sink: 0.08, shut: 0.12, deadpan: 0.6 } as const;

/**
 * How those at the table look on at whoever is alone with the crickets: they turn to stare at them
 * as `in` says, in seconds, most of the way (`share`) and no further than `most` radians, so that
 * their face never turns from the camera, leaning in `lean` radians; and back from the crickets'
 * `rise`.
 */
const STARE = { in: [0.1, 0.4], share: 0.85, most: 1.2, lean: 0.08 } as const;

/**
 * A volley of tomatoes' times, in seconds: when each is thrown, from the stunt's start, and how long
 * each flies; how long it shields its face, from its start; and how long it takes to peek out, to
 * wipe its face, and to settle.
 */
export const TOMATOES = {
	thrown: [0.3, 0.47, 0.63, 0.78, 0.92],
	fly: 0.36,
	shield: 1.45,
	peek: 0.2,
	wipe: 0.55,
	settle: 0.2,
} as const;

/** When each tomato hits, in seconds from the stunt's start. */
export const TOMATO_HITS: readonly number[] = TOMATOES.thrown.map((at) => at + TOMATOES.fly);

/**
 * When a volley of tomatoes moves on, in seconds from its start: it peeks out from behind its arms,
 * wipes its face, settles, and it's over.
 */
export const TOMATOES_AT = {
	peek: TOMATOES.shield,
	wipe: TOMATOES.shield + TOMATOES.peek,
	settle: TOMATOES.shield + TOMATOES.peek + TOMATOES.wipe,
	end: TOMATOES.shield + TOMATOES.peek + TOMATOES.wipe + TOMATOES.settle,
} as const;

/**
 * How long `move` takes, in seconds, played at its own pace: a launch with its run back, `back`, or
 * without one, its hop back.
 */
export function stuntLength(move: StuntMove, back?: RunBack | null): number {
	switch (move.stunt) {
		case 'launched': {
			const from = launchTimes(move.to).back;
			return from + (back ? back.time : LAUNCH.back) + LAUNCH.settle;
		}
		case 'blownBack':
			return BLOWN.fall + BLOWN.lie + BLOWN.rise + BLOWN.settle;
		case 'scorched':
			return SCORCHED.length;
		case 'floated':
			return FLOATED.grow + FLOATED.rise + FLOATED.drift + FLOATED.sink + FLOATED.land;
		case 'dizzy':
			return DIZZY.length;
		case 'pie':
			return PIE_AT.end;
		case 'crickets':
			return CRICKETS.length;
		case 'tomatoes':
			return TOMATOES_AT.end;
		case 'watermelon':
			return WATERMELON.length;
	}
}

/**
 * How long of `move` a moment shows, in seconds at its own pace: all of it, but a launch, whose run
 * back only sets off in it, and goes on after it, in the plaza's own view.
 */
export function shownLength(move: StuntMove): number {
	return move.stunt === 'launched' ? launchTimes(move.to).back + RUN.shown : stuntLength(move);
}

/**
 * How many times its own pace `move` plays at for what a moment shows of it (`shownLength`) to last
 * no longer than `within` seconds: quickened to fit, never slowed.
 */
export function paceWithin(move: StuntMove, within: number): number {
	const length = shownLength(move);
	return within > 0 && within < length ? length / within : 1;
}

/**
 * When a launch to `to` gets going, in seconds from its start: its spring pops, it leaves, it lands
 * where it flies to, and it starts back.
 */
export function launchTimes(to: LaunchSpot): {
	readonly pop: number;
	readonly off: number;
	readonly land: number;
	readonly back: number;
} {
	const pop = LAUNCH.wait + LAUNCH.press;
	const off = pop + LAUNCH.pop;
	const land = off + LAUNCH.fly;
	const there = to === 'fountain' ? LAUNCH.bob + LAUNCH.climb + LAUNCH.shake : LAUNCH.tada;
	return { pop, off, land, back: land + there };
}

/**
 * How long a launch to `to` takes to run back a way `length` metres long, in seconds at its own
 * pace, played `pace` times that pace: at its running speed, or quicker, to be back and settled
 * within `until` seconds of its start, but never in less than `RUN.least`.
 */
export function runTime(to: LaunchSpot, length: number, pace: number, until?: number): number {
	let real = length / RUN.speed;
	if (until !== undefined) {
		const left = until - (launchTimes(to).back + LAUNCH.settle) / pace;
		real = Math.min(real, left);
	}
	return Math.max(RUN.least, real) * pace;
}

/**
 * The sounds `move` makes, in the order it makes them: a launch's, with its run back, `back`, or
 * without one, its hop back.
 */
export function stuntBeats(move: StuntMove, back?: RunBack | null): readonly Beat[] {
	switch (move.stunt) {
		case 'launched': {
			const times = launchTimes(move.to);
			return [
				{ at: times.pop, sound: 'boing' },
				{ at: times.off, sound: 'whoosh' },
				{ at: times.land, sound: move.to === 'fountain' ? 'splash' : 'thud' },
				{ at: times.back + (back ? back.time : LAUNCH.back), sound: 'thud' },
			];
		}
		case 'blownBack':
			return [
				{ at: 0, sound: 'whoosh' },
				{ at: BLOWN.fall, sound: 'thud' },
			];
		case 'scorched':
			return [{ at: 0, sound: 'zap' }];
		case 'floated':
			return [{ at: FLOATED.grow * 0.5, sound: 'whistle' }];
		case 'dizzy':
			return [{ at: 0, sound: 'boing' }];
		case 'pie':
			return [
				{ at: 0, sound: 'whoosh' },
				{ at: PIE_AT.hit, sound: 'splat' },
			];
		case 'crickets': {
			const beats: Beat[] = CRICKETS.chirps.map((at) => ({ at, sound: 'chirp' }));
			beats.push({ at: CRICKETS.roll, sound: 'rustle' });
			return beats.sort((a, b) => a.at - b.at);
		}
		case 'tomatoes':
			// A whoosh every other throw, softer than one each, and a splat at each hit.
			return [
				...TOMATOES.thrown.flatMap((at, i): Beat[] =>
					i % 2 === 0 ? [{ at, sound: 'whoosh' }] : [],
				),
				...TOMATO_HITS.map((at): Beat => ({ at, sound: 'splat' })),
			].sort((a, b) => a.at - b.at);
		case 'watermelon':
			return [
				{ at: 0, sound: 'fall' },
				{ at: WATERMELON_AT.hit, sound: 'bonk' },
				{ at: WATERMELON_AT.split, sound: 'crack' },
			];
	}
}

/** The face `move` makes `t` seconds in. */
export function stuntMood(move: StuntMove, t: number): Mood {
	switch (move.stunt) {
		case 'launched':
			return move.to === 'rim' && t >= launchTimes('rim').land && t < launchTimes('rim').back
				? 'grin'
				: 'wow';
		case 'blownBack':
			return 'wow';
		case 'scorched':
			return t < SCORCHED.shock ? 'wow' : 'sus';
		case 'floated':
			return 'happy';
		case 'dizzy':
			return 'sus';
		case 'pie':
			// Wide-eyed as it comes, and deadpan in the cream once its plate drops off.
			return t < PIE_AT.drop ? 'wow' : 'sus';
		case 'crickets':
			return t < CRICKETS.start ? 'wow' : 'sus';
		case 'tomatoes':
			// Aghast behind its arms, then sour as it wipes its face.
			return t < TOMATOES_AT.peek ? 'wow' : 'sus';
		case 'watermelon':
			// Wide-eyed as they look up at it, and dazed, then deadpan, under it.
			return t < WATERMELON_AT.hit ? 'wow' : 'sus';
	}
}

/** Whether `move` leaves the character sooty while it plays. */
export const sooty = (move: StuntMove): boolean => move.stunt === 'scorched';

/**
 * Whether `move` covers what the character wears on its head `t` seconds in, at its own pace, or
 * with less motion (`still`) for its whole time: a watermelon's half, worn as a helmet from when it
 * splits until it goes.
 */
export const covered = (move: StuntMove, t: number, still: boolean): boolean =>
	move.stunt === 'watermelon' && (still || (t >= WATERMELON_AT.split && t < WATERMELON_AT.off));

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
/** Eases 0 to 1 in and out, as smoothstep does. */
export const smooth = (x: number): number => {
	const u = clamp01(x);
	return u * u * (3 - 2 * u);
};
/** Eases 0 to 1 out: quick off the mark, settling at the end. */
export const easeOut = (x: number): number => 1 - (1 - clamp01(x)) ** 2;
const mix = (a: number, b: number, w: number): number => a + (b - a) * w;

/**
 * The point `u` of the way along an arc from `a` to `b`, as something thrown flies: evenly across
 * the ground, and up over the higher of the two by `peak` at its middle.
 */
export function arcAt(a: Spot3, b: Spot3, peak: number, u: number): Spot3 {
	const k = clamp01(u);
	const top = Math.max(a.y, b.y) + peak;
	// A parabola through both ends and its top: its rise from each end to the top.
	const up = top - a.y;
	const down = top - b.y;
	// Where along it the top is, from how far each end is under it.
	const m = Math.sqrt(up) / (Math.sqrt(up) + Math.sqrt(down) || 1);
	const y =
		k <= m ? top - up * ((k - m) / (m || 1)) ** 2 : top - down * ((k - m) / (1 - m || 1)) ** 2;
	return { x: mix(a.x, b.x, k), y, z: mix(a.z, b.z, k) };
}

/** How far apart the ways round the fountain a launch to the close-up's side tries are, in radians. */
const WAY_STEP = (5 * Math.PI) / 180;

/** Where a launch the way `way` from the fountain's middle lands, `out` metres out from it. */
const outAt = (way: number, out: number): Spot3 => ({
	x: FOUNTAIN.x + Math.sin(way) * out,
	y: 0,
	z: FOUNTAIN.z + Math.cos(way) * out,
});

/**
 * The way from the fountain's middle a launch from `from` lands, as a pose faces (0 toward +z): on
 * its side of the fountain, or from its very middle, its front. With the close-up's side, `shownTo`:
 * no further round the fountain from that side than SHOWN_SIDE, and of those ways, the nearest to
 * its own side where the close-up sees it, in the water and on the rim, past the plaza's trees and
 * posts (closeUpSees).
 */
function landingWay(from: Spot3, shownTo: number | null | undefined): number {
	const dx = from.x - FOUNTAIN.x;
	const dz = from.z - FOUNTAIN.z;
	const own = Math.hypot(dx, dz) > 1e-6 ? Math.atan2(dx, dz) : 0;
	if (shownTo === null || shownTo === undefined) return own;
	const round = Math.max(-SHOWN_SIDE, Math.min(SHOWN_SIDE, wrapAngle(own - shownTo)));
	const steps = Math.round(SHOWN_SIDE / WAY_STEP);
	const ways = [round];
	for (let k = -steps; k <= steps; k++) ways.push(k * WAY_STEP);
	ways.sort((a, b) => Math.abs(a - round) - Math.abs(b - round));
	const seen = ways.find((w) =>
		[SPLASH_OUT, RIM_OUT].every((out) => closeUpSees(outAt(shownTo + w, out), shownTo)),
	);
	return shownTo + (seen ?? round);
}

/**
 * Where a launch from `from` lands at `to`, with the close-up's side, `shownTo`, if it's at a table:
 * the spot, and whether it's in the water.
 */
export function landing(
	to: LaunchSpot,
	from: Spot3,
	shownTo?: number | null,
): Spot3 & { readonly water: boolean } {
	const way = landingWay(from, shownTo);
	const ux = Math.sin(way);
	const uz = Math.cos(way);
	if (to === 'rim') {
		return {
			x: FOUNTAIN.x + ux * RIM_OUT,
			y: BASIN.top,
			z: FOUNTAIN.z + uz * RIM_OUT,
			water: false,
		};
	}
	return {
		x: FOUNTAIN.x + ux * SPLASH_OUT,
		y: BASIN.water - SINK,
		z: FOUNTAIN.z + uz * SPLASH_OUT,
		water: true,
	};
}

/** Where a launch into the water climbs out onto the rim: beside where it landed in the water. */
export function rimFor(from: Spot3, shownTo?: number | null): Spot3 {
	const { x, y, z } = landing('rim', from, shownTo);
	return { x, y, z };
}

/** How high a flight `across` metres long rises over its higher end, in metres. */
const flightPeak = (across: number): number => Math.min(3.2, Math.max(1.4, 1 + 0.22 * across));
/** How high a hop back `across` metres long rises over its higher end, in metres. */
const hopPeak = (across: number): number => Math.min(2.2, Math.max(0.6, 0.5 + 0.16 * across));
const across = (a: Spot3, b: Spot3): number => Math.hypot(b.x - a.x, b.z - a.z);

/** Writes where the character is drawn, `at`, as how far that is from where its pose has it. */
function drawnAt(out: StuntPose, at: Spot3, now: Place): void {
	out.x = at.x - now.x;
	out.y = at.y - now.y;
	out.z = at.z - now.z;
}

/** Both arms toward `left` and `right`, as far as `w`. */
function holdArms(out: StuntPose, left: number, right: number, w: number): void {
	out.arms[0] = left;
	out.arms[1] = right;
	out.arming[0] = out.arming[1] = clamp01(w);
}

/** Thrown by a spring out of its pouf, along an arc to the fountain, into it or onto its rim, and back. */
function launched(
	to: LaunchSpot,
	t: number,
	{ from, now, shownTo, back, ground }: StuntPlace,
	out: StuntPose,
): void {
	const land = landing(to, from, shownTo);
	const rim = rimFor(from, shownTo);
	const times = launchTimes(to);
	const there = to === 'fountain' ? rim : land;
	// Which way it faces flying there, and flying back, from the way its own pose faces.
	const ahead = wrapAngle(facingToward(from.x, from.z, land.x, land.z) - now.facing);
	const homeward = wrapAngle(facingToward(there.x, there.z, now.x, now.z) - now.facing);
	// Which way it faces at the fountain: to the close-up's camera, or back the way it came.
	const shown = shownTo === null || shownTo === undefined ? null : wrapAngle(shownTo - now.facing);
	const faces = shown ?? homeward;
	const flail = Math.sin(TAU * 3 * t);
	// Until it leaves, where it was as it started, so that how its own pose rises or turns to the
	// camera meanwhile doesn't carry it off the spot the spring throws it from.
	const sat = (dy: number): Spot3 => ({ x: from.x, y: from.y + dy, z: from.z });
	if (t < LAUNCH.wait) {
		// Sitting a beat, as the camera comes in on it, a shiver running through it.
		drawnAt(out, sat(0), now);
		out.roll = 0.03 * Math.sin(TAU * 7 * t) * smooth(t / 0.2);
		return;
	}
	if (t < times.pop) {
		// Sinking into its pouf as the spring under it winds, squashed, and turning the way it flies.
		const u = smooth((t - LAUNCH.wait) / LAUNCH.press);
		drawnAt(out, sat(-SPRING.press * u), now);
		out.squash = 0.3 * u;
		out.turn = ahead * u;
		holdArms(out, 0.9, 0.9, u);
		return;
	}
	if (t < times.off) {
		// The spring pops out of the pouf and throws it straight up, stretched.
		const u = (t - times.pop) / LAUNCH.pop;
		drawnAt(out, sat(mix(-SPRING.press, SPRING.reach, easeOut(u))), now);
		out.squash = mix(0.3, -0.3, smooth(u));
		out.turn = ahead;
		holdArms(out, ARM.up, ARM.up, 1);
		return;
	}
	if (t < times.land) {
		const u = (t - times.off) / LAUNCH.fly;
		const top = sat(SPRING.reach);
		drawnAt(out, arcAt(top, land, flightPeak(across(top, land)), u), now);
		out.squash = -0.3 * (1 - smooth(u * 3));
		// Head over heels once, upright again as it lands, and to the close-up's camera, turning the
		// short way round as it comes down, so that it lands facing it.
		out.tip = -TAU * smooth(u);
		out.turn =
			shown === null
				? ahead
				: ahead + wrapAngle(shown - ahead) * smooth((t - times.land + TURN_THERE) / TURN_THERE);
		holdArms(out, ARM.up + 0.35 * flail, ARM.up - 0.35 * flail, 1);
		return;
	}
	if (t >= times.back) {
		const s = t - times.back;
		const arms = to === 'rim' ? ARM.up : ARM.out;
		if (back && back.route.length > 1) runBack(s, back, there, faces, arms, now, ground, out);
		else hopBack(s, there, faces, now, out);
		return;
	}
	const s = t - times.land;
	if (to === 'rim') {
		// On its feet on the rim, arms up, turning to the camera, or back the way it came.
		drawnAt(out, land, now);
		out.squash = 0.35 * (1 - clamp01(s / 0.25)) ** 2;
		out.turn = shown ?? mix(ahead, homeward, smooth(s / TURN_THERE));
		holdArms(out, ARM.up, ARM.up, 1);
		return;
	}
	if (s < LAUNCH.bob) {
		// In the water to its middle, bobbing, arms flailing.
		drawnAt(
			out,
			{ x: land.x, y: land.y + 0.04 * Math.sin((TAU * s) / (LAUNCH.bob / 2)), z: land.z },
			now,
		);
		out.turn = shown ?? ahead;
		holdArms(out, ARM.up + 0.3 * flail, ARM.up - 0.3 * flail, 1);
		return;
	}
	if (s < LAUNCH.bob + LAUNCH.climb) {
		const u = (s - LAUNCH.bob) / LAUNCH.climb;
		drawnAt(out, arcAt(land, rim, 0.3, u), now);
		out.turn = shown ?? mix(ahead, homeward, smooth(u));
		holdArms(out, ARM.out, ARM.out, 1);
		return;
	}
	// On the rim, shaking off like a wet dog, quick turns to and fro dying down.
	const k = (s - LAUNCH.bob - LAUNCH.climb) / LAUNCH.shake;
	const shake = Math.sin(TAU * 6 * (s - LAUNCH.bob - LAUNCH.climb)) * (1 - clamp01(k));
	drawnAt(out, rim, now);
	out.turn = faces + 0.55 * shake;
	out.roll = 0.18 * shake;
	holdArms(out, ARM.out, ARM.out, 1);
}

// Kept from call to call, so that drawing a run makes no garbage.
const onRoute = { x: 0, z: 0 };

/**
 * Running back on foot `s` seconds into its way back, `back`, from `there`, on the rim, where it
 * faced `faces` and held its arms at `arms`: hopping down off the rim onto the paving, running along
 * the way, arms pumping, up onto where its own pose has it, `now`, and settling there, turning to
 * face as it does.
 */
function runBack(
	s: number,
	back: RunBack,
	there: Spot3,
	faces: number,
	arms: number,
	now: Place,
	ground: number,
	out: StuntPose,
): void {
	const end = { x: now.x, z: now.z };
	const length = routeLength(back.route);
	const speed = length / back.time;
	const d = Math.min(length, speed * s);
	const turned = wrapAngle(headingAlong(back.route, Math.min(d, length - 0.01), end) - now.facing);
	if (s >= back.time) {
		// Back, with a squash as it lands, turning to face as it did.
		const v = (s - back.time) / LAUNCH.settle;
		drawnAt(out, now, now);
		out.squash = 0.3 * (1 - clamp01(v)) ** 2;
		out.turn = turned * (1 - smooth(v));
		holdArms(out, ARM.out, ARM.out, 1 - smooth(v));
		return;
	}
	alongRoute(back.route, d, onRoute, end);
	// Off the rim with a hop, on the ground, and up onto where it was with another.
	const first = back.route[1];
	const off = first ? Math.hypot(first.x - there.x, first.z - there.z) : 0;
	const up = Math.min(RUN.up, length - off);
	let y = ground;
	if (d < off) {
		const u = d / off;
		y = mix(there.y, ground, u) + 0.25 * Math.sin(Math.PI * u);
	} else if (d > length - up) {
		const u = (d - (length - up)) / up;
		y = mix(ground, now.y, u) + 0.15 * Math.sin(Math.PI * u);
	}
	// Its steps, easing in as it sets off and out as it gets there.
	const going = smooth(s / 0.15) * smooth((length - d) / 0.3);
	const swing = Math.sin((Math.PI * d) / RUN.stride);
	drawnAt(out, { x: onRoute.x, y: y + 0.06 * Math.abs(swing) * going, z: onRoute.z }, now);
	out.turn = faces + wrapAngle(turned - faces) * smooth(s / 0.25);
	out.lean = 0.22 * going;
	out.roll = 0.06 * swing * going;
	out.feet[0] = 0.16 * swing * going;
	out.feet[1] = -0.16 * swing * going;
	const pumping = smooth(s / 0.2);
	holdArms(
		out,
		mix(arms, ARM.out + 0.6 * swing * going, pumping),
		mix(arms, ARM.out - 0.6 * swing * going, pumping),
		1,
	);
}

/**
 * Hopping back from `there` to where its own pose has it, `now`, `s` seconds after it set off,
 * turning round on the way to face as it did, and settling: where no way back on foot was found.
 */
function hopBack(s: number, there: Spot3, faces: number, now: Place, out: StuntPose): void {
	if (s >= LAUNCH.back) {
		const v = (s - LAUNCH.back) / LAUNCH.settle;
		drawnAt(out, now, now);
		out.squash = 0.3 * (1 - clamp01(v)) ** 2;
		holdArms(out, ARM.up, ARM.up, 1 - smooth(v));
		return;
	}
	const u = s / LAUNCH.back;
	drawnAt(out, arcAt(there, now, hopPeak(across(there, now)), u), now);
	out.squash = -0.15 * (1 - smooth(u * 4));
	out.turn = faces * (1 - smooth(u));
	holdArms(out, ARM.up, ARM.up, 1);
}

/** Blown back off where it is onto the ground, its legs up, and climbing back. */
function blownBack(t: number, { now, ground }: StuntPlace, out: StuntPose): void {
	const backX = -Math.sin(now.facing);
	const backZ = -Math.cos(now.facing);
	const down = ground - now.y;
	const place = (w: number, rise: number): void => {
		out.x = backX * BLOWN_BACK * w;
		out.z = backZ * BLOWN_BACK * w;
		out.y = down * w + rise;
	};
	const lieFrom = BLOWN.fall;
	const riseFrom = lieFrom + BLOWN.lie;
	const settleFrom = riseFrom + BLOWN.rise;
	if (t < lieFrom) {
		const u = t / BLOWN.fall;
		const e = easeOut(u);
		place(e, 0.2 * Math.sin(Math.PI * u));
		out.tip = LYING * e;
		out.squash = -0.15 * Math.sin(Math.PI * u);
		holdArms(out, ARM.up, ARM.up, u * 3);
		return;
	}
	if (t < riseFrom) {
		const s = t - lieFrom;
		// Its legs kicking in the air, in and out of it.
		const kicking = smooth(s / 0.1) * smooth((BLOWN.lie - s) / 0.15);
		const kick = Math.sin(TAU * 3.5 * s);
		place(1, 0);
		out.tip = LYING + 0.07 * Math.sin(TAU * 2.2 * s) * kicking;
		out.squash = 0.15 * (1 - clamp01(s / 0.15)) ** 2;
		out.feet[0] = (0.14 + 0.1 * kick) * kicking;
		out.feet[1] = (0.14 - 0.1 * kick) * kicking;
		holdArms(out, ARM.up - 0.25 * kick, ARM.up + 0.25 * kick, 1);
		return;
	}
	if (t < settleFrom) {
		const u = (t - riseFrom) / BLOWN.rise;
		const e = smooth(u);
		place(1 - e, 0.3 * Math.sin(Math.PI * u));
		out.tip = LYING * (1 - e);
		holdArms(out, ARM.up, ARM.up, 1 - 0.5 * e);
		return;
	}
	const v = (t - settleFrom) / BLOWN.settle;
	out.squash = 0.18 * (1 - clamp01(v)) ** 2;
	holdArms(out, ARM.up, ARM.up, 0.5 * (1 - smooth(v)));
}

/** A flash, a jolt that shakes it stiff, its hat knocked up, then dazed, and sooty all along. */
function scorched(t: number, out: StuntPose): void {
	const { jolt, shock, hat, length, recover } = SCORCHED;
	if (t < jolt) {
		const u = t / jolt;
		out.y = 0.12 * Math.sin(Math.PI * u);
		out.squash = -0.2 * Math.sin(Math.PI * u);
	}
	if (t < hat) {
		const u = t / hat;
		out.hat = 0.6 * 4 * u * (1 - u);
	}
	const going = smooth((length - t) / recover);
	if (t < shock) {
		// Shaking stiff, dying down by the time it's dazed.
		const fading = 1 - smooth((t - jolt) / (shock - jolt));
		const buzz = Math.sin(TAU * 22 * t) * fading;
		out.roll = 0.06 * Math.sin(TAU * 19 * t) * fading;
		holdArms(out, 1.15 + 0.12 * buzz, 1.15 - 0.12 * buzz, t / 0.06);
		return;
	}
	const dazed = smooth((t - shock) / 0.3) * going;
	out.roll = 0.05 * Math.sin(TAU * 0.9 * (t - shock)) * going;
	out.eyes = 1 - 0.38 * dazed;
	holdArms(out, mix(1.15, 0.7, dazed), mix(1.15, 0.7, dazed), going);
}

/** Lifted by a balloon in its hand, drifting, and back down where it was. */
function floated(t: number, { now }: StuntPlace, out: StuntPose): void {
	const { grow, rise, drift, sink, land } = FLOATED;
	const up = grow;
	const high = up + rise;
	const down = high + drift;
	const landed = down + sink;
	const aloft = rise + drift + sink;
	// Its arm up holding the balloon, the other its own.
	out.arms[1] = ARM.up;
	out.arming[1] = t < landed ? smooth(t / 0.25) : 1 - smooth((t - landed) / land);
	const lift =
		t < up ? 0 : t < high ? smooth((t - up) / rise) : t < down ? 1 : 1 - smooth((t - down) / sink);
	// One sway to its right and back over its time aloft, and a bob while it drifts.
	const flight = clamp01((t - up) / aloft);
	const side = FLOAT_DRIFT * Math.sin(TAU * flight);
	const bob = t >= high && t < down ? 0.07 * Math.sin((TAU * (t - high)) / drift) : 0;
	out.x = Math.cos(now.facing) * side;
	out.z = -Math.sin(now.facing) * side;
	out.y = FLOAT_HIGH * lift + bob;
	const swing = Math.sin(TAU * 1.7 * t) * lift;
	out.roll = 0.1 * Math.sin(TAU * flight * 1.5) * lift;
	out.feet[0] = 0.06 * swing;
	out.feet[1] = -0.06 * swing;
	if (t >= landed) out.squash = 0.18 * (1 - clamp01((t - landed) / land)) ** 2;
}

/**
 * Its arms shielding its face from a volley: raised high and swung forward, as far as the arms
 * reach, in radians; and its head turned away from it, its eyes squeezed shut.
 */
const SHIELD = { arms: 2.3, reach: 0.95, turn: -0.3 } as const;
const SQUINT = 0.3;
/** The hand that wipes its face, raised and swung forward toward it, and the other, in radians. */
const WIPE = { arms: 2, reach: 1.15, sweep: 0.35, other: 1, otherReach: 0.3 } as const;
/** How open its eyes are as it peeks out and wipes its face, sour. */
const SOUR = 0.75;

/** Holds its arms up before its face, as far as `w`. */
function shielding(out: StuntPose, w: number): void {
	holdArms(out, SHIELD.arms, SHIELD.arms, w);
	out.reach[0] = out.reach[1] = SHIELD.reach;
}

/** How hard the hit at `at` jolts it `t` seconds in: from 0 to 1 and back, over a quarter second. */
const jolt = (t: number, at: number): number => {
	const s = (t - at) / 0.25;
	return s > 0 && s < 1 ? Math.sin(Math.PI * s) * (1 - s) : 0;
};

/**
 * Pelted by a volley of tomatoes: its arms up before its face and its head turned away as the first
 * comes, each hit jolting it, then peeking out, wiping its face with one hand, and settling.
 */
function tomatoes(t: number, out: StuntPose): void {
	const { peek, wipe, settle, end } = TOMATOES_AT;
	// Each hit knocks it back a little and squashes it, rolling it to one side then the other.
	for (let i = 0; i < TOMATO_HITS.length; i++) {
		const j = jolt(t, TOMATO_HITS[i] ?? 0);
		out.lean -= 0.18 * j;
		out.squash += 0.16 * j;
		out.roll += (i % 2 === 0 ? 0.1 : -0.1) * j;
	}
	if (t < peek) {
		const up = smooth(t / 0.25);
		shielding(out, up);
		out.turn = SHIELD.turn * up;
		out.eyes = mix(1, SQUINT, up);
		return;
	}
	if (t < wipe) {
		// Peeking out, its arms coming down, one to wipe.
		const u = smooth((t - peek) / TOMATOES.peek);
		holdArms(out, mix(SHIELD.arms, WIPE.other, u), mix(SHIELD.arms, WIPE.arms, u), 1);
		out.reach[0] = mix(SHIELD.reach, WIPE.otherReach, u);
		out.reach[1] = mix(SHIELD.reach, WIPE.reach, u);
		out.turn = SHIELD.turn * (1 - u);
		out.eyes = mix(SQUINT, SOUR, u);
		return;
	}
	if (t < settle) {
		// Wiping its face with one hand, to and fro.
		const u = (t - wipe) / TOMATOES.wipe;
		const sweep = Math.sin(TAU * 2.5 * u) * Math.sin(Math.PI * u);
		holdArms(out, WIPE.other, WIPE.arms, 1);
		out.reach[0] = WIPE.otherReach;
		out.reach[1] = WIPE.reach + WIPE.sweep * sweep;
		out.roll -= 0.06 * sweep;
		out.eyes = SOUR;
		return;
	}
	// Itself again.
	const v = smooth((t - settle) / (end - settle));
	holdArms(out, WIPE.other, WIPE.arms, 1 - v);
	out.reach[0] = WIPE.otherReach;
	out.reach[1] = WIPE.reach;
	out.eyes = mix(SOUR, 1, v);
}

/** How far into being dizzy its wobble is, `t` seconds in: 0 at its start and end, 1 between. */
export const dizziness = (t: number): number =>
	smooth(Math.min(t / DIZZY.in, (DIZZY.length - t) / DIZZY.out));

/** Wobbling round and round, its eyes half shut, while stars circle its head. */
function dizzy(t: number, out: StuntPose): void {
	const w = dizziness(t);
	const round = TAU * 1.3 * t;
	out.roll = 0.17 * Math.sin(round) * w;
	out.lean = 0.1 * Math.cos(round) * w;
	out.turn = 0.15 * Math.sin(TAU * 0.55 * t) * w;
	out.eyes = 1 - 0.45 * w;
	holdArms(out, 0.8, 0.8, 0.6 * w);
}

/** How far a pie's hit knocks its head back, in radians, and how far it stays leaning back after. */
const PIE_KNOCK = 0.34;
const PIE_LEANING = 0.05;
/**
 * How stiffly its arms stick out while it stands frozen, and how far they droop as it stands
 * deadpan, raised from its sides, in radians.
 */
const PIE_STIFF = ARM.out + 0.25;
const PIE_DROOP = 1;
/** How open its eyes are as it stands deadpan in the cream, and squeezed shut as it shakes it off. */
const PIE_DEADPAN = 0.62;
const PIE_SQUEEZED = 0.3;
/** When it blinks as it stands deadpan, in seconds from when its plate drops off. */
const PIE_BLINKS = [0.14, 0.4] as const;
/** How shut a blink at `at` has its eyes `d` seconds in, from 0 to 1, shut for 0.06 s either side. */
const blinking = (d: number, at: number): number => 1 - clamp01(Math.abs(d - at) / 0.06);

/**
 * A pie flying into its face: a flinch as it comes, the hit knocking its head back, frozen stiff
 * under the plate, deadpan in the cream as the plate slides down and drops off, blinking twice, then
 * shaking the cream off, as a wet dog shakes off water.
 */
function pie(t: number, out: StuntPose): void {
	const { hit, drop, shake, settle, end } = PIE_AT;
	if (t < hit) {
		// Seeing it come: leaning away, its arms coming up.
		const u = smooth((t - hit * 0.3) / (hit * 0.7));
		out.lean = -0.07 * u;
		holdArms(out, ARM.out, ARM.out, 0.5 * u);
		return;
	}
	const s = t - hit;
	// Knocked back by the hit and springing back up, dying down to a lean back it holds till the end.
	const knock = Math.sin(26 * s) * Math.exp(-6 * s);
	const leaning = mix(0.07, PIE_LEANING, smooth(s / 0.3)) * (1 - smooth((t - settle) / PIE.settle));
	out.lean = -leaning - PIE_KNOCK * knock;
	out.squash = 0.22 * smooth(s / 0.04) * Math.exp(-9 * s) * Math.cos(TAU * 2.5 * s);
	if (t < drop) {
		// Frozen stiff under the plate, its arms jolted out, trembling a little.
		const jolt = smooth(s / 0.05);
		const tremble = 0.03 * Math.sin(TAU * 16 * s) * jolt * smooth((drop - t) / 0.1);
		holdArms(
			out,
			mix(ARM.out, PIE_STIFF, jolt) + tremble,
			mix(ARM.out, PIE_STIFF, jolt) - tremble,
			mix(0.5, 1, jolt),
		);
		return;
	}
	if (t < shake) {
		// Deadpan in the cream, its arms drooping, blinking twice.
		const d = t - drop;
		const blink = Math.max(blinking(d, PIE_BLINKS[0]), blinking(d, PIE_BLINKS[1]));
		const droop = mix(PIE_STIFF, PIE_DROOP, smooth(d / PIE.deadpan));
		holdArms(out, droop, droop, 1);
		out.eyes = mix(1, PIE_DEADPAN, smooth(d / 0.1)) * (1 - 0.85 * blink);
		return;
	}
	if (t < settle) {
		// Shaking the cream off, quick turns to and fro dying down, its eyes squeezed shut.
		const q = t - shake;
		const shaking = Math.sin(TAU * 6 * q) * (1 - clamp01(q / PIE.shake));
		out.turn = 0.5 * shaking;
		out.roll = 0.16 * shaking;
		holdArms(out, PIE_DROOP, PIE_DROOP, 1);
		out.eyes = mix(PIE_DEADPAN, PIE_SQUEEZED, smooth(q / 0.08));
		return;
	}
	// Itself again.
	const v = smooth((t - settle) / (end - settle));
	holdArms(out, PIE_DROOP, PIE_DROOP, 1 - v);
	out.eyes = mix(PIE_SQUEEZED, 1, v);
}

/** How far into shrinking one alone with the crickets is, `t` seconds in: 0 at both ends. */
const shrinking = (t: number): number =>
	smooth((t - CRICKETS.start * 0.6) / CRICKETS.shrink) *
	(1 - smooth((t - CRICKETS.rise) / (CRICKETS.length - CRICKETS.rise)));

/**
 * Alone with the crickets: a start as the spotlight drops on it, wide-eyed, its arms flung a little
 * out; then shrinking into its seat, hunched, its arms tucked in and its eyes lowered, glancing to
 * one side and the other at those who stare; and back up as it ends.
 */
function crickets(t: number, out: StuntPose): void {
	const jolt = t < CRICKETS.start ? Math.sin((Math.PI * t) / CRICKETS.start) : 0;
	const shrunk = shrinking(t);
	out.y = 0.05 * jolt - SHRINK.sink * shrunk;
	out.squash = -0.1 * jolt + SHRINK.squash * shrunk;
	out.lean = SHRINK.hunch * shrunk;
	const settled = CRICKETS.start + CRICKETS.shrink;
	out.turn =
		SHRINK.glance * Math.sin(TAU * 0.75 * (t - settled)) * smooth((t - settled) / 0.25) * shrunk;
	out.eyes = 1 - (1 - SHRINK.eyes) * shrunk;
	holdArms(out, 0.7 * jolt, 0.7 * jolt, Math.max(jolt, shrunk));
}

/**
 * A watermelon dropped on its head: looking up at it, wide-eyed, as it falls; squashed into its seat
 * as it hits, its eyes shut and its arms flung out; popping back up, stretched and wobbling, wearing
 * half of it; and deadpan in it, blinking once, until it goes.
 */
function watermelon(t: number, out: StuntPose): void {
	const { look, hit, up, worn, off } = WATERMELON_AT;
	const { squash, sink, shut, deadpan } = MELON_SQUASH;
	if (t < hit) {
		// Looking up at it as it comes: leaning back, its arms coming up a little.
		const u = smooth((t - look) / (hit - look));
		out.lean = -0.16 * u;
		holdArms(out, 0.6, 0.6, u);
		return;
	}
	const s = t - hit;
	if (t < up) {
		// Squashed into its seat as it hits, wobbling as it settles, its eyes shut.
		const hitting = smooth(s / 0.05);
		out.squash = squash * hitting + 0.05 * Math.sin(TAU * 7 * s) * Math.exp(-8 * s);
		out.y = -sink * hitting;
		out.lean = -0.16 * (1 - hitting);
		out.eyes = mix(1, shut, hitting);
		const flung = mix(0.6, ARM.out, hitting);
		holdArms(out, flung, flung, 1);
		return;
	}
	if (t < worn) {
		// Popping back up, stretched past its height and back, its eyes opening.
		const u = (t - up) / (worn - up);
		out.squash = mix(squash, 0, smooth(u)) - 0.24 * Math.sin(Math.PI * u);
		out.y = -sink * (1 - smooth(u)) + 0.05 * Math.sin(Math.PI * u);
		out.eyes = mix(shut, deadpan, smooth(u));
		holdArms(out, ARM.out, ARM.out, 1 - 0.5 * smooth(u));
		return;
	}
	// Deadpan in it, a wobble dying down and a blink, then itself again as it goes.
	const d = t - worn;
	const going = smooth((t - off) / (WATERMELON.length - off));
	out.squash = 0.05 * Math.sin(TAU * 4 * d) * Math.exp(-7 * d) * (1 - going);
	out.eyes = mix(deadpan, 1, going) * (1 - 0.85 * blinking(d, 0.35));
	holdArms(out, ARM.out, ARM.out, 0.5 * (1 - going));
}

/**
 * How far one at the table turns to stare at whoever is alone with the crickets, sitting at
 * `toward`, from where its own pose has it, `now`: most of the way, never so far that its face
 * turns from the camera.
 */
function stareTurn(toward: Spot3, now: Place): number {
	const way = wrapAngle(facingToward(now.x, now.z, toward.x, toward.z) - now.facing);
	return Math.max(-STARE.most, Math.min(STARE.most, way * STARE.share));
}

/**
 * Writes how one at the table looks on at whoever is alone with the crickets, sitting at `toward`,
 * `t` seconds into it at its own pace, over its own pose at `now`, into `out`, and returns it: it
 * turns to stare at them, leaning in, and back as it ends. Its face is its own.
 */
export function lookOnPose(t: number, toward: Spot3, now: Place, out: StuntPose): StuntPose {
	clear(out);
	if (!(t >= 0) || t >= CRICKETS.length) return out;
	const [from, to] = STARE.in;
	const w =
		smooth((t - from) / (to - from)) *
		(1 - smooth((t - CRICKETS.rise) / (CRICKETS.length - CRICKETS.rise)));
	out.turn = stareTurn(toward, now) * w;
	out.lean = STARE.lean * w;
	return out;
}

/** Writes the still pose one looking on holds with less motion into `out`, and returns it. */
export function stillLookOn(toward: Spot3, now: Place, out: StuntPose): StuntPose {
	clear(out);
	out.turn = stareTurn(toward, now);
	return out;
}

/**
 * Writes `move`'s pose `t` seconds in, played at its own pace, at `place`, into `out`, and returns
 * it. Past its length, it's at rest.
 */
export function stuntPose(
	move: StuntMove,
	t: number,
	place: StuntPlace,
	out: StuntPose,
): StuntPose {
	clear(out);
	if (!(t >= 0) || t >= stuntLength(move, place.back)) return out;
	switch (move.stunt) {
		case 'launched':
			launched(move.to, t, place, out);
			break;
		case 'blownBack':
			blownBack(t, place, out);
			break;
		case 'scorched':
			scorched(t, out);
			break;
		case 'floated':
			floated(t, place, out);
			break;
		case 'dizzy':
			dizzy(t, out);
			break;
		case 'pie':
			pie(t, out);
			break;
		case 'crickets':
			crickets(t, out);
			break;
		case 'tomatoes':
			tomatoes(t, out);
			break;
		case 'watermelon':
			watermelon(t, out);
			break;
	}
	return out;
}

/**
 * Writes the still pose `move` holds for its time with less motion into `out`, and returns it: its
 * shape where it stands, never moved away, tipped over or swinging.
 */
export function stillPose(move: StuntMove, out: StuntPose): StuntPose {
	clear(out);
	switch (move.stunt) {
		case 'launched':
			out.lean = -0.12;
			holdArms(out, ARM.up, ARM.up, 1);
			break;
		case 'blownBack':
			out.tip = -0.3;
			holdArms(out, ARM.up, ARM.up, 1);
			break;
		case 'scorched':
			out.hat = 0.25;
			holdArms(out, 1.15, 1.15, 1);
			break;
		case 'floated':
			out.arms[1] = ARM.up;
			out.arming[1] = 1;
			break;
		case 'dizzy':
			out.roll = 0.12;
			out.eyes = 0.55;
			holdArms(out, 0.8, 0.8, 0.6);
			break;
		case 'pie':
			// Deadpan in the cream, which its effects hold on its face.
			out.lean = -PIE_LEANING;
			out.eyes = PIE_DEADPAN;
			holdArms(out, PIE_DROOP, PIE_DROOP, 1);
			break;
		case 'crickets':
			out.squash = SHRINK.squash;
			out.lean = SHRINK.hunch;
			out.eyes = SHRINK.eyes;
			holdArms(out, 0, 0, 1);
			break;
		case 'tomatoes':
			// Shielding its face, its eyes shut, the splats its effects hold on it.
			shielding(out, 1);
			out.eyes = SQUINT;
			break;
		case 'watermelon':
			// Deadpan under the half on its head, which its effects hold there.
			out.squash = 0.08;
			out.eyes = MELON_SQUASH.deadpan;
			holdArms(out, ARM.out, ARM.out, 0.5);
			break;
	}
	return out;
}

/** Adds `stunt`'s moves to `pose`, as far as `w`, from 0, none of them, to 1. */
export function applyStunt(stunt: StuntPose, pose: Pose, w: number): void {
	if (w <= 0) return;
	pose.x += stunt.x * w;
	pose.y += stunt.y * w;
	pose.z += stunt.z * w;
	pose.facing += stunt.turn * w;
	pose.tip += stunt.tip * w;
	pose.lean += stunt.lean * w;
	pose.sway += stunt.roll * w;
	pose.squash += stunt.squash * w;
	pose.hat += stunt.hat * w;
	pose.eyes = Math.min(pose.eyes, mix(1, stunt.eyes, w));
	for (const k of [0, 1] as const) {
		pose.feet[k] += stunt.feet[k] * w;
		const arming = stunt.arming[k] * w;
		if (arming <= 0) continue;
		pose.arms[k] = mix(pose.arms[k], stunt.arms[k], arming);
		pose.reach[k] = mix(pose.reach[k], stunt.reach[k], arming);
	}
}

/**
 * Where a point of a character's body is on the plaza as `pose` draws it, tipped over as it is:
 * `up` metres over its feet, `ahead` metres before it, and `side` metres toward the side its
 * second arm (`Pose.arms[1]`) hangs from.
 */
export function onBody(pose: Readonly<Pose>, up: number, ahead = 0, side = 0): Spot3 {
	const s = pose.scale;
	// Tipped over about its middle.
	const y0 = (up - TIP_PIVOT) * s;
	const z0 = ahead * s;
	const y = y0 * Math.cos(pose.tip) - z0 * Math.sin(pose.tip) + TIP_PIVOT * s;
	const z = y0 * Math.sin(pose.tip) + z0 * Math.cos(pose.tip);
	const x = side * s;
	// Then turned the way it faces.
	const cos = Math.cos(pose.facing);
	const sin = Math.sin(pose.facing);
	return { x: pose.x + x * cos + z * sin, y: pose.y + y, z: pose.z - x * sin + z * cos };
}
