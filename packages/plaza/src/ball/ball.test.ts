import { describe, expect, it } from 'vitest';
import { createCrowd, type Crowd, type Member } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { WALKER_GAIT } from '../avatars/gait';
import { createMaterials } from '../kit/materials';
import { BALL_SPOT } from '../layout';
import { createPlazaGrid } from '../nav/walkable';
import { createOutline } from '../outline';
import { createRandom } from '../random';
import type { SceneKit, Ticker } from '../sceneKit';
import { createBall } from './ball';
import { TOUCH } from './kicks';

const DT = 1 / 60;
const grid = createPlazaGrid();

const standing = (x: number, z: number): Member => ({
	design: PLAYER,
	x,
	z,
	facing: 0,
	wanders: false,
	gait: WALKER_GAIT,
});

/**
 * The same crowd each time: the player far off by the plaza's corner, one standing on the ball's
 * spot's line, and one about to walk across it.
 */
const crowdOf = (): Crowd =>
	createCrowd({
		members: [standing(-8, 8), standing(2, BALL_SPOT.z), standing(3.5, BALL_SPOT.z - 0.7)],
		grid,
		ground: () => 0,
		random: createRandom(1),
		wander: false,
	});

/** A window with no keys pressed and no gamepads. */
const fakeWindow = (): Window =>
	Object.assign(new EventTarget(), {
		navigator: { getGamepads: () => [] },
		document: { activeElement: null, body: null },
	}) as unknown as Window;

describe('createBall', () => {
	it('rolls through characters standing and walking, leaving each as it was', () => {
		const tickers: Ticker[] = [];
		// The ball uses only these of a plaza's kit, and is given neither the stunts nor a sound.
		const kit = {
			materials: createMaterials(),
			outline: createOutline(),
			onFrame: (ticker: Ticker) => void tickers.push(ticker),
			reducedMotion: false,
		} as SceneKit;
		const withBall = crowdOf();
		const without = crowdOf();
		// Whatever the ball asks the crowd to do, besides looking at it.
		const asked: string[] = [];
		const watched: Crowd = {
			...withBall,
			avatars: withBall.avatars,
			face: (...args) => {
				asked.push('face');
				withBall.face(...args);
			},
			walkTo: (...args) => {
				asked.push('walkTo');
				return withBall.walkTo(...args);
			},
		};
		let clock = 0;
		const kicks: unknown[] = [];
		const ball = createBall({
			kit,
			window: fakeWindow(),
			crowd: watched,
			player: 0,
			ground: () => [],
			walks: () => true,
			walkTo: () => asked.push('walk the player'),
			onKick: (kick) => void kicks.push(kick),
			now: () => clock * 1000,
		});
		for (const crowd of [withBall, without]) crowd.walkTo(2, 3.5, BALL_SPOT.z + 2);
		// Kicked from its spot along its line, through both of them.
		ball.roll({ at: BALL_SPOT, heading: 0, power: 0.8 }, 0);
		let furthest = Number.NEGATIVE_INFINITY;
		const nearest = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
		for (let frame = 0; frame < 4 / DT; frame++) {
			clock += DT;
			for (const crowd of [withBall, without]) crowd.step(DT, clock);
			for (const ticker of tickers) ticker(DT, clock);
			const { x, z } = ball.object.position;
			furthest = Math.max(furthest, x);
			for (const id of [1, 2]) {
				const a = withBall.find(id);
				if (a) nearest[id - 1] = Math.min(nearest[id - 1] ?? 0, Math.hypot(a.x - x, a.z - z));
			}
		}
		// It rolled into each of them, the walker as they crossed its line, and on past them.
		for (const near of nearest) expect(near).toBeLessThan(TOUCH / 2);
		expect(furthest).toBeGreaterThan(3.5 + TOUCH);
		// Nobody moved, turned, posed or reacted otherwise than without it, and nobody kicked it.
		expect(withBall.avatars).toEqual(without.avatars);
		expect(asked).toEqual([]);
		expect(kicks).toEqual([]);
		ball.dispose();
	});
});
