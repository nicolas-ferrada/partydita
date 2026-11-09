// The plaza view's camera, following the player: it eases toward where it should look, so it never
// jumps when the player starts or stops, or when what covers the top of the screen changes, and it
// never moves faster than the player walks.
import { PLAYER_GAIT } from '../avatars/gait';
import { blendAt, stepBlend } from '../blend';
import type { Shot } from '../shot';
import { coverOf, followShot, type Spot } from './frame';

/**
 * How quickly the camera catches up with where it should look, per second: see stepBlend. It never
 * overshoots, so it suits reduced motion as it is.
 */
export const FOLLOW_RATE = 8;

export interface FollowCamera {
	/**
	 * The plaza view's shot `dt` seconds on, for the player at `player` on a screen of `aspect`,
	 * width over height, whose top `cover` of its height, as a share, something covers: none when
	 * left out. A screen of a new shape is framed at once: its canvas is drawn anew anyway. A cover
	 * eases in and out, even on a screen of a new shape, so that a panel that folds, a notice that
	 * comes or the plaza growing back from a table's strip never moves the camera at once.
	 */
	update(dt: number, player: Spot, aspect: number, cover?: number): Shot;
}

/** `from` moved toward `to` by `step` at most. */
function approach(from: Spot, to: Spot, step: number): Spot {
	const gap = Math.hypot(to.x - from.x, to.z - from.z);
	if (gap <= step) return { x: to.x, z: to.z };
	const k = step / gap;
	return { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k };
}

export function createFollowCamera(): FollowCamera {
	const x = blendAt(0);
	const z = blendAt(0);
	let covered = blendAt(0);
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
	return {
		update(dt, player, aspect, cover = 0) {
			const coveredBefore = covered.value;
			// The first shot takes the cover as it is: there's no shot before it to ease from.
			if (Number.isNaN(framedFor)) covered = blendAt(coverOf(cover));
			else {
				covered.goal = coverOf(cover);
				stepBlend(covered, FOLLOW_RATE, dt);
			}
			const goal = followShot(player, aspect, covered.value);
			if (aspect !== framedFor) aim = goal.target;
			else {
				// A cover easing in or out moves it as before, however fast: the player isn't walking it.
				if (covered.value !== coveredBefore) {
					const before = followShot(player, aspect, coveredBefore).target;
					aim = { x: aim.x + goal.target.x - before.x, z: aim.z + goal.target.z - before.z };
				}
				const walked = Math.hypot(player.x - last.x, player.z - last.z);
				aim = approach(aim, goal.target, Math.max(PLAYER_GAIT.speed * dt, walked));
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
			} else {
				stepBlend(x, FOLLOW_RATE, dt);
				stepBlend(z, FOLLOW_RATE, dt);
			}
			return { ...goal, target: { x: x.value, y: goal.target.y, z: z.value } };
		},
	};
}
