// The plaza view's camera, following the player: it eases toward where it should look, so it never
// jumps when the player starts or stops, or when what covers the top, the foot or the left of the
// screen changes, and it never moves faster than the player walks.
import { PLAYER_GAIT } from '../avatars/gait';
import { blendAt, stepBlend } from '../blend';
import { OVERVIEW_ASPECT } from '../overview';
import type { Shot } from '../shot';
import { coversOf, followFraming, followShot, halfWidth, sideOf, type Spot } from './frame';

/**
 * How quickly the camera catches up with where it should look, per second, where its view is as
 * wide as the overview's: see stepBlend. It never overshoots, so it suits reduced motion as it is.
 */
export const FOLLOW_RATE = 8;

/**
 * How quickly the camera catches up with the player walking on a screen of `aspect`, width over
 * height: at FOLLOW_RATE where its view is as wide as the overview's, as on any screen down to about
 * 5:4 (followFraming), and as much quicker as its view is narrower. At one rate, it would lag as
 * many metres behind a player walking at a pace on any screen, so a bigger share of a narrow one:
 * on a phone in portrait, walking into a front corner, the side of the player's body went past the
 * screen's edge.
 */
export function followRate(aspect: number): number {
	const width = (shape: number) => halfWidth(followFraming(shape), shape);
	return FOLLOW_RATE * Math.max(1, width(OVERVIEW_ASPECT) / width(aspect));
}

export interface FollowCamera {
	/**
	 * The plaza view's shot `dt` seconds on, for the player at `player` on a screen of `aspect`,
	 * width over height, whose top `cover` of its height, as a share, something covers, whose foot
	 * `foot` of it, and whose left `side` of its width: none when left out. A screen of a new shape
	 * is framed at once: its canvas is drawn anew anyway. A cover eases in and out, even on a screen
	 * of a new shape, so that a notice that comes, a card over the screen's bar, the entry's card
	 * going or the plaza growing back from a table's strip never moves the camera at once.
	 */
	update(
		dt: number,
		player: Spot,
		aspect: number,
		cover?: number,
		foot?: number,
		side?: number,
	): Shot;
}

/** `from` moved toward `to` by `step` at most. */
function approach(from: Spot, to: Spot, step: number): Spot {
	const gap = Math.hypot(to.x - from.x, to.z - from.z);
	if (gap <= step) return { x: to.x, z: to.z };
	const k = step / gap;
	return { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k };
}

export function createFollowCamera(): FollowCamera {
	// Where the camera looks is the sum of two parts. The first eases after the player walking, as
	// quickly as followRate says. The second is what moved where it should look with no walk, which
	// it has yet to make up: a cover easing in or out, or the player put somewhere at once. That
	// eases away at FOLLOW_RATE on a screen of any shape, so it moves the camera as gently on a
	// narrow screen as on a wide one.
	const x = blendAt(0);
	const z = blendAt(0);
	const restX = blendAt(0);
	const restZ = blendAt(0);
	let coveredTop = blendAt(0);
	let coveredFoot = blendAt(0);
	let coveredSide = blendAt(0);
	let framedFor = Number.NaN;
	// What the blends ease after: where the camera should look, or on its way there, for where it
	// should look can move faster than the player walks. The view narrows toward the camera, so
	// while the camera holds still toward it, as at the plaza's front or with the player within the
	// slack, a player walking slantwise near the side of the screen drifts outward on it too, and
	// the camera has to make up both; and kept over the plaza, it slides along the plaza's edges,
	// which lie aslant of the view. So it gains on where the camera should look no faster than the
	// player's pace, and the blends, which never go faster than what they ease after, never outrun
	// the player. A player moved further in a frame, as one put somewhere at once, moves it as far.
	let aim: Spot = { x: 0, z: 0 };
	let last: Spot = { x: 0, z: 0 };
	/** Moves `aim` to `to` with no walk: the first part takes it at once, and the second eases it in. */
	const moveAim = (to: Spot): void => {
		const shift = { x: to.x - aim.x, z: to.z - aim.z };
		aim = to;
		x.value += shift.x;
		z.value += shift.z;
		restX.value -= shift.x;
		restZ.value -= shift.z;
	};
	return {
		update(dt, player, aspect, cover = 0, foot = 0, side = 0) {
			const topBefore = coveredTop.value;
			const footBefore = coveredFoot.value;
			const sideBefore = coveredSide.value;
			const covers = coversOf(cover, foot);
			const left = sideOf(side);
			// The first shot takes the covers as they are: there's no shot before it to ease from.
			if (Number.isNaN(framedFor)) {
				coveredTop = blendAt(covers.top);
				coveredFoot = blendAt(covers.bottom);
				coveredSide = blendAt(left);
			} else {
				coveredTop.goal = covers.top;
				coveredFoot.goal = covers.bottom;
				coveredSide.goal = left;
				stepBlend(coveredTop, FOLLOW_RATE, dt);
				stepBlend(coveredFoot, FOLLOW_RATE, dt);
				stepBlend(coveredSide, FOLLOW_RATE, dt);
			}
			const goal = followShot(
				player,
				aspect,
				coveredTop.value,
				coveredFoot.value,
				coveredSide.value,
			);
			if (aspect !== framedFor) aim = goal.target;
			else {
				// A cover easing in or out moves it as before, however fast: the player isn't walking it.
				if (
					coveredTop.value !== topBefore ||
					coveredFoot.value !== footBefore ||
					coveredSide.value !== sideBefore
				) {
					const before = followShot(player, aspect, topBefore, footBefore, sideBefore).target;
					moveAim({ x: aim.x + goal.target.x - before.x, z: aim.z + goal.target.z - before.z });
				}
				const pace = PLAYER_GAIT.speed * dt;
				aim = approach(aim, goal.target, pace);
				const walked = Math.hypot(player.x - last.x, player.z - last.z);
				if (walked > pace) moveAim(approach(aim, goal.target, walked - pace));
			}
			last = { x: player.x, z: player.z };
			x.goal = aim.x;
			z.goal = aim.z;
			if (aspect !== framedFor) {
				framedFor = aspect;
				for (const b of [x, z]) {
					b.value = b.goal;
					b.velocity = 0;
				}
				for (const b of [restX, restZ]) {
					b.value = 0;
					b.velocity = 0;
				}
			} else {
				const rate = followRate(aspect);
				stepBlend(x, rate, dt);
				stepBlend(z, rate, dt);
				stepBlend(restX, FOLLOW_RATE, dt);
				stepBlend(restZ, FOLLOW_RATE, dt);
			}
			return {
				...goal,
				target: { x: x.value + restX.value, y: goal.target.y, z: z.value + restZ.value },
			};
		},
	};
}
