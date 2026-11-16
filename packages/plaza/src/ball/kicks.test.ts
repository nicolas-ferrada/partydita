import { describe, expect, it } from 'vitest';
import { PLAYER_GAIT } from '../avatars/gait';
import { inReach, KICK, nudge, REACH, shot, TOUCH, touches } from './kicks';

const FRAME = 1 / 60;
/** How far the player moves in a frame at full pace along (x, z), one long. */
const stepAlong = (x: number, z: number, share = 1) => ({
	x: x * PLAYER_GAIT.speed * share * FRAME,
	z: z * PLAYER_GAIT.speed * share * FRAME,
});

describe('touches and inReach', () => {
	it('touch side by side, and reach a step away', () => {
		const ball = { x: 0, z: 0 };
		expect(touches({ x: TOUCH - 0.01, z: 0 }, ball)).toBe(true);
		expect(touches({ x: TOUCH + 0.01, z: 0 }, ball)).toBe(false);
		expect(inReach({ x: 0, z: REACH }, ball)).toBe(true);
		expect(inReach({ x: 0, z: REACH + 0.01 }, ball)).toBe(false);
	});
});

describe('nudge', () => {
	const ball = { x: 1, z: 2 };

	it('kicks the ball on, from the player toward it, walking into it at full pace', () => {
		const player = { x: 1 - TOUCH + 0.05, z: 2 };
		expect(nudge(player, stepAlong(1, 0), FRAME, ball)).toEqual({
			at: { x: 1, z: 2 },
			heading: 0,
			power: KICK.nudge,
		});
	});

	it('kicks it the way from the player to it, not the way they walk', () => {
		const player = { x: 1, z: 2 - TOUCH + 0.05 };
		const kick = nudge(player, stepAlong(Math.SQRT1_2, Math.SQRT1_2), FRAME, ball);
		expect(kick?.heading).toBeCloseTo(90, 9);
	});

	it('kicks softer walking slower, down to a floor', () => {
		const player = { x: 1 - TOUCH + 0.05, z: 2 };
		expect(nudge(player, stepAlong(1, 0, 0.8), FRAME, ball)?.power).toBeCloseTo(KICK.nudge * 0.8);
		expect(nudge(player, stepAlong(1, 0, 0.3), FRAME, ball)?.power).toBeCloseTo(KICK.nudge * 0.6);
	});

	it('kicks nothing out of touch, standing still, or walking away from it', () => {
		expect(nudge({ x: 0, z: 2 - TOUCH - 0.1 }, stepAlong(1, 0), FRAME, { x: 0, z: 2 })).toBeNull();
		const player = { x: 1 - TOUCH + 0.05, z: 2 };
		expect(nudge(player, { x: 0, z: 0 }, FRAME, ball)).toBeNull();
		expect(nudge(player, stepAlong(1, 0, 0.05), FRAME, ball)).toBeNull();
		expect(nudge(player, stepAlong(-1, 0), FRAME, ball)).toBeNull();
		expect(nudge(player, stepAlong(0, 1), FRAME, ball)).toBeNull();
		expect(nudge(player, stepAlong(1, 0), 0, ball)).toBeNull();
	});
});

describe('shot', () => {
	it('shoots the ball hard from the player toward it, within reach', () => {
		expect(shot({ x: 0, z: 0 }, 0, { x: 0, z: -1 })).toEqual({
			at: { x: 0, z: -1 },
			heading: 270,
			power: KICK.shot,
		});
	});

	it('shoots it the way the player faces from right over it', () => {
		// Facing +x.
		expect(shot({ x: 3, z: 3 }, Math.PI / 2, { x: 3, z: 3 })?.heading).toBeCloseTo(0, 9);
	});

	it('shoots nothing out of reach', () => {
		expect(shot({ x: 0, z: 0 }, 0, { x: REACH + 0.1, z: 0 })).toBeNull();
	});
});
