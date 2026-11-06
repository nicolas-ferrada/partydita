// The plaza view's camera, following the player: it eases toward where it should look, so it never
// jumps when the player starts or stops.
import { blendAt, stepBlend } from '../blend';
import type { Shot } from '../shot';
import { followShot, type Spot } from './frame';

/**
 * How quickly the camera catches up with where it should look, per second: see stepBlend. It never
 * overshoots, so it suits reduced motion as it is.
 */
export const FOLLOW_RATE = 8;

export interface FollowCamera {
	/**
	 * The plaza view's shot `dt` seconds on, for the player at `player` on a screen of `aspect`,
	 * width over height. A screen of a new shape is framed at once: its canvas is drawn anew anyway.
	 */
	update(dt: number, player: Spot, aspect: number): Shot;
}

export function createFollowCamera(): FollowCamera {
	const x = blendAt(0);
	const z = blendAt(0);
	let framedFor = Number.NaN;
	return {
		update(dt, player, aspect) {
			const goal = followShot(player, aspect);
			x.goal = goal.target.x;
			z.goal = goal.target.z;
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
