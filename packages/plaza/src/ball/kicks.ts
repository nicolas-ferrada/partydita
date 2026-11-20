// How the player kicks the ball: walking into it nudges it on, the faster the harder, and a press
// with it near shoots it, each from the player toward the ball.
import { BODY_RADIUS } from '../avatars/body';
import { PLAYER_GAIT } from '../avatars/gait';
import { headingOf, type Place } from '../walk';
import { BALL, type BallKick } from './roll';

/** How hard each kick is: walking into the ball at full pace, and a press. */
export const KICK = { nudge: 0.45, shot: 0.85 } as const;

/** Walking into the ball slower than this share of the player's pace nudges it as hard as at it. */
const SLOWEST = 0.6;

/** Moving slower than this, in metres per second, the player walks into nothing. */
const STILL = 0.3;

/** From the player's middle to the ball's, at most, for them to touch: side by side. */
export const TOUCH = BODY_RADIUS + BALL.radius;

/** From the player's middle to the ball's, at most, for a press to kick it: about a step away. */
export const REACH = 1.3;

const between = (a: Place, b: Place): number => Math.sqrt((b.x - a.x) ** 2 + (b.z - a.z) ** 2);

/** Whether the player at `player` touches the ball at `ball`. */
export const touches = (player: Place, ball: Place): boolean => between(player, ball) < TOUCH;

/** Whether the player at `player` stands near enough the ball at `ball` for a press to kick it. */
export const inReach = (player: Place, ball: Place): boolean => between(player, ball) <= REACH;

/**
 * The kick the player gives the ball at `ball`, walking into it: from `player`, where they are now,
 * having moved `moved` over the last `dt` seconds. Null unless they touch it, moving toward it.
 */
export function nudge(player: Place, moved: Place, dt: number, ball: Place): BallKick | null {
	if (!touches(player, ball) || !(dt > 0)) return null;
	const speed = Math.sqrt(moved.x ** 2 + moved.z ** 2) / dt;
	const toward = moved.x * (ball.x - player.x) + moved.z * (ball.z - player.z);
	if (speed < STILL || toward <= 0) return null;
	const pace = Math.min(1, Math.max(SLOWEST, speed / PLAYER_GAIT.speed));
	return {
		at: { x: ball.x, z: ball.z },
		heading: headingOf(ball.x - player.x, ball.z - player.z),
		power: KICK.nudge * pace,
	};
}

/**
 * The kick of a press, the player at `player` facing `facing` (radians, 0 toward +z, as an avatar
 * faces): toward the ball at `ball`, or the way they face from right over it. Null when it's out of
 * their reach.
 */
export function shot(player: Place, facing: number, ball: Place): BallKick | null {
	if (!inReach(player, ball)) return null;
	const x = ball.x - player.x;
	const z = ball.z - player.z;
	const over = Math.sqrt(x * x + z * z) < 1e-6;
	return {
		at: { x: ball.x, z: ball.z },
		heading: over ? headingOf(Math.sin(facing), Math.cos(facing)) : headingOf(x, z),
		power: KICK.shot,
	};
}
