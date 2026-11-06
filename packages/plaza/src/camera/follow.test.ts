import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { createCrowd } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { groundDirection } from '../input/ground';
import { BOUNDS, createPlazaGrid, groundHeight } from '../nav/walkable';
import { createRandom } from '../random';
import { applyShot, cameraPosition, type Shot } from '../shot';
import { createFollowCamera } from './follow';
import { followShot } from './frame';

const DT = 1 / 60;
const PHONE = 390 / 844;
const PC = 1440 / 900;
/** The player's pace, in metres per second, and how tall an avatar stands, in metres. */
const PACE = 2.6;
const AVATAR = 0.93;

describe('createFollowCamera', () => {
	it('frames the player at once on its first frame, and on a screen of a new shape', () => {
		const follow = createFollowCamera();
		const player = { x: 3, z: 4 };
		expect(follow.update(DT, player, PC).target).toEqual(followShot(player, PC).target);
		follow.update(DT, { x: 6, z: 4 }, PC);
		expect(follow.update(DT, { x: 6, z: 4 }, PHONE).target).toEqual(
			followShot({ x: 6, z: 4 }, PHONE).target,
		);
	});

	it('eases to where it should look, never past it', () => {
		const follow = createFollowCamera();
		follow.update(DT, { x: -8, z: 0 }, PHONE);
		const goal = followShot({ x: 8, z: 0 }, PHONE).target;
		let last = follow.update(DT, { x: 8, z: 0 }, PHONE).target;
		const start = followShot({ x: -8, z: 0 }, PHONE).target;
		// It sets off gently, however far it has to go.
		expect(Math.abs(last.x - start.x)).toBeLessThan(0.02 * (goal.x - start.x));
		for (let i = 0; i < 120; i++) {
			const target = follow.update(DT, { x: 8, z: 0 }, PHONE).target;
			expect(target.x).toBeGreaterThanOrEqual(last.x);
			expect(target.x).toBeLessThanOrEqual(goal.x + 1e-9);
			last = target;
		}
		expect(last.x).toBeCloseTo(goal.x, 2);
	});

	// A tour of the plaza by every way of walking: steered into the fountain and along the edges,
	// let go, and sent by taps to its far corners.
	const TOUR: readonly (
		| { readonly steer: readonly [number, number]; readonly seconds: number }
		| { readonly tap: readonly [number, number]; readonly seconds: number }
	)[] = [
		{ steer: [0, 1], seconds: 3 },
		{ steer: [-1, 0], seconds: 5 },
		{ steer: [0, -1], seconds: 4 },
		{ steer: [0, 0], seconds: 1 },
		{ steer: [1, 0], seconds: 10 },
		{ steer: [0.7, 0.7], seconds: 6 },
		{ steer: [-1, 0], seconds: 3 },
		{ steer: [-0.6, -0.8], seconds: 8 },
		{ steer: [0, 0], seconds: 1 },
		{ tap: [BOUNDS.x0 + 0.3, BOUNDS.z1 - 0.3], seconds: 12 },
		{ tap: [BOUNDS.x1 - 0.3, BOUNDS.z0 + 0.3], seconds: 14 },
		{ tap: [BOUNDS.x1 - 0.3, BOUNDS.z1 - 0.3], seconds: 8 },
	];

	for (const [name, aspect] of [
		['a phone in portrait', PHONE],
		['a wide PC screen', PC],
	] as const) {
		it(`keeps the player on ${name}, and never jumps, all over the plaza`, () => {
			const crowd = createCrowd({
				members: [
					{ design: PLAYER, ...PLAYER_START, wanders: false, gait: { speed: PACE, cadence: 13 } },
				],
				grid: createPlazaGrid(),
				ground: groundHeight,
				random: createRandom(1),
				wander: false,
			});
			const player = crowd.avatars[0];
			if (!player) throw new Error('no player');
			const follow = createFollowCamera();
			const camera = new PerspectiveCamera();
			let shot: Shot = follow.update(DT, player, aspect);
			let time = 0;
			let largestMove = 0;
			for (const leg of TOUR) {
				if ('tap' in leg) crowd.walkTo(0, ...leg.tap);
				for (let frame = 0; frame < leg.seconds / DT; frame++) {
					if ('steer' in leg) {
						const eye = cameraPosition(shot);
						const forward = { x: shot.target.x - eye.x, z: shot.target.z - eye.z };
						const way = groundDirection({ x: leg.steer[0], y: leg.steer[1] }, forward);
						crowd.steer(0, way.x, way.z);
					}
					time += DT;
					crowd.step(DT, time);
					const next = follow.update(DT, player, aspect);
					largestMove = Math.max(
						largestMove,
						Math.hypot(next.target.x - shot.target.x, next.target.z - shot.target.z),
					);
					shot = next;
					applyShot(camera, shot, aspect);
					const feet = new Vector3(player.x, player.height.value, player.z).project(camera);
					const head = new Vector3(player.x, player.height.value + AVATAR, player.z).project(
						camera,
					);
					const where = `${player.x.toFixed(2)}, ${player.z.toFixed(2)} at ${time.toFixed(2)} s`;
					expect(Math.abs(feet.x), where).toBeLessThan(0.92);
					expect(feet.y, where).toBeGreaterThan(-0.92);
					expect(head.y, where).toBeLessThan(0.95);
				}
			}
			// It never moves faster than the player walks: no jump, starting, stopping or turning.
			expect(largestMove).toBeLessThanOrEqual(PACE * DT * 1.01);
			// And the tour took the player to the plaza's far corners.
			expect(player.x).toBeCloseTo(BOUNDS.x1 - 0.3, 1);
			expect(player.z).toBeCloseTo(BOUNDS.z1 - 0.3, 1);
		});
	}
});
