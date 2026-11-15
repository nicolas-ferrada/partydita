import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { PLAYER_START } from '../avatars/avatars';
import { createCrowd } from '../avatars/crowd';
import { PLAYER } from '../avatars/design';
import { PLAYER_GAIT } from '../avatars/gait';
import { groundDirection } from '../input/ground';
import { BOUNDS, CLEARANCE, createPlazaGrid, groundHeight } from '../nav/walkable';
import { createRandom } from '../random';
import { applyShot, cameraPosition, type Shot } from '../shot';
import { createFollowCamera, FOLLOW_RATE, followRate } from './follow';
import { coversOf, followShot } from './frame';

const DT = 1 / 60;
const PHONE = 390 / 844;
const PC = 1440 / 900;
/** The player's pace, in metres per second, and how tall an avatar stands, in metres. */
const PACE = PLAYER_GAIT.speed;
const AVATAR = 0.93;

describe('followRate', () => {
	it("is FOLLOW_RATE where the view is as wide as the overview's, and quicker the narrower", () => {
		for (const aspect of [PC, 16 / 9, 21 / 9]) expect(followRate(aspect)).toBe(FOLLOW_RATE);
		// Down to about 5:4, the view opens up to keep the overview's width.
		expect(followRate(4 / 3)).toBeCloseTo(FOLLOW_RATE, 9);
		expect(followRate(1)).toBeGreaterThan(FOLLOW_RATE + 1);
		expect(followRate(PHONE)).toBeGreaterThan(followRate(1));
	});
});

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

	it('frames the player below what covers the screen at once on its first frame', () => {
		const player = { x: -1, z: BOUNDS.z0 + 0.2 };
		expect(createFollowCamera().update(DT, player, PHONE, 0.37).target).toEqual(
			followShot(player, PHONE, 0.37).target,
		);
	});

	it('eases to a new cover without a jump, even on a screen that changes shape every frame', () => {
		// At the back of the plaza, where a panel unfolding moves where it looks the most.
		const player = { x: -1, z: BOUNDS.z0 + 0.2 };
		const from = followShot(player, PHONE).target;
		const to = followShot(player, PHONE, 0.37).target;
		const whole = Math.hypot(to.x - from.x, to.z - from.z);
		expect(whole).toBeGreaterThan(3);
		for (const reshaped of [false, true]) {
			const follow = createFollowCamera();
			let last = follow.update(DT, player, PHONE).target;
			let largestMove = 0;
			for (let frame = 0; frame < 2 / DT; frame++) {
				// A shape that changes by a hair frames the player at once, as a host that grows does.
				const aspect = reshaped && frame % 2 === 0 ? PHONE * (1 + 1e-9) : PHONE;
				const target = follow.update(DT, player, aspect, 0.37).target;
				largestMove = Math.max(largestMove, Math.hypot(target.x - last.x, target.z - last.z));
				last = target;
			}
			expect(largestMove, `reshaped: ${reshaped}`).toBeLessThan(0.1 * whole);
			expect(last.x).toBeCloseTo(to.x, 2);
			expect(last.z).toBeCloseTo(to.z, 2);
		}
	});

	it("eases to a cover at the left and back without a jump, as the entry's card comes and goes", () => {
		// Where the plaza starts the player, which the card at a computer's left would cover.
		const player = { x: PLAYER_START.x, z: PLAYER_START.z };
		const [aspect, top, card] = [1000 / 600, 64 / 600, 472 / 1000];
		const open = followShot(player, aspect, top).target;
		const aside = followShot(player, aspect, top, 0, card).target;
		const whole = Math.hypot(aside.x - open.x, aside.z - open.z);
		expect(whole).toBeGreaterThan(1);
		const follow = createFollowCamera();
		let last = follow.update(DT, player, aspect, top).target;
		let largestMove = 0;
		for (const [side, to] of [
			[card, aside],
			[0, open],
		] as const) {
			for (let frame = 0; frame < 2 / DT; frame++) {
				const target = follow.update(DT, player, aspect, top, 0, side).target;
				largestMove = Math.max(largestMove, Math.hypot(target.x - last.x, target.z - last.z));
				last = target;
			}
			expect(last.x).toBeCloseTo(to.x, 2);
			expect(last.z).toBeCloseTo(to.z, 2);
		}
		expect(largestMove).toBeLessThan(0.1 * whole);
	});

	it('frames the player clear of what covers its left at once on its first frame', () => {
		const player = { x: PLAYER_START.x, z: PLAYER_START.z };
		expect(createFollowCamera().update(DT, player, PC, 0.1, 0, 0.4).target).toEqual(
			followShot(player, PC, 0.1, 0, 0.4).target,
		);
	});

	it('eases to a new cover at the foot without a jump, as a card comes over the bar', () => {
		// At the front of the plaza, where a card over the bar moves where it looks the most.
		const player = { x: 0, z: BOUNDS.z1 - 0.2 };
		const [top, bar, card] = [56 / 844, 114 / 844, 258 / 844];
		const from = followShot(player, PHONE, top, bar).target;
		const to = followShot(player, PHONE, top, card).target;
		const whole = Math.hypot(to.x - from.x, to.z - from.z);
		expect(whole).toBeGreaterThan(1);
		const follow = createFollowCamera();
		let last = follow.update(DT, player, PHONE, top, bar).target;
		let largestMove = 0;
		for (let frame = 0; frame < 2 / DT; frame++) {
			const target = follow.update(DT, player, PHONE, top, card).target;
			largestMove = Math.max(largestMove, Math.hypot(target.x - last.x, target.z - last.z));
			last = target;
		}
		expect(largestMove).toBeLessThan(0.1 * whole);
		expect(last.x).toBeCloseTo(to.x, 2);
		expect(last.z).toBeCloseTo(to.z, 2);
	});

	// A tour of the plaza by every way of walking: steered into the table and along the edges,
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

	// A cover over 37% of the top of a phone in portrait, and 30% of a 1440×900 screen, as a panel
	// there would take. And on a 390×844 phone, the chip and the gear over its top, 12 px in and 44
	// px tall, and at its foot the bar, 12 px in and 76 px tall, with Play rising 26 px over it, and
	// the Daily Trivia's card over that, as on a phone (frame.test.ts).
	const TOP = (12 + 44) / 844;
	const BAR = (12 + 76 + 26) / 844;
	const CARD = (8 + 128 + 8) / 844;
	for (const [name, aspect, cover, foot] of [
		['a phone in portrait', PHONE, 0, 0],
		['a phone in portrait, under a panel', PHONE, 0.37, 0],
		['a phone in portrait, over its bar', PHONE, TOP, BAR],
		["a phone in portrait, over its bar and the Daily Trivia's card", PHONE, TOP, BAR + CARD],
		['a wide PC screen', PC, 0, 0],
		['a wide PC screen, under a panel', PC, 0.3, 0],
	] as const) {
		// Where the foot's cover's top edge lies on screen, from -1 at its bottom to 1 at its top.
		const footEdge = -1 + 2 * coversOf(cover, foot).bottom;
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
			let shot: Shot = follow.update(DT, player, aspect, cover, foot);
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
					const next = follow.update(DT, player, aspect, cover, foot);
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
					// Below what covers the top of the screen, if anything does, and above what covers its
					// foot: never under the bar or the card.
					expect(head.y, where).toBeLessThan(0.95 - 2 * cover);
					expect(feet.y, where).toBeGreaterThan(footEdge);
				}
			}
			// It never moves faster than the player walks: no jump, starting, stopping or turning.
			expect(largestMove).toBeLessThanOrEqual(PACE * DT + 1e-9);
			// And the tour took the player to the plaza's far corners.
			expect(player.x).toBeCloseTo(BOUNDS.x1 - 0.3, 1);
			expect(player.z).toBeCloseTo(BOUNDS.z1 - 0.3, 1);
		});

		it(`never outruns the player walking into the plaza's corners on ${name}, from any way in, and keeps their sides on screen`, () => {
			// Into each corner of the walkable ground, as far as a player stands there, straight from
			// 8 m away at every 5° that starts on the ground. Nothing on the way turns them, so this
			// holds wherever the corners' props stand.
			const camera = new PerspectiveCamera();
			const corners = [
				[BOUNDS.x0 + 0.2, BOUNDS.z0 + 0.2],
				[BOUNDS.x1 - 0.2, BOUNDS.z0 + 0.2],
				[BOUNDS.x0 + 0.2, BOUNDS.z1 - 0.2],
				[BOUNDS.x1 - 0.2, BOUNDS.z1 - 0.2],
			] as const;
			let walks = 0;
			for (const [cx, cz] of corners) {
				for (let degrees = 0; degrees < 360; degrees += 5) {
					const angle = (degrees * Math.PI) / 180;
					const way = { x: Math.cos(angle), z: Math.sin(angle) };
					const start = { x: cx - way.x * 8, z: cz - way.z * 8 };
					const onGround =
						start.x >= BOUNDS.x0 &&
						start.x <= BOUNDS.x1 &&
						start.z >= BOUNDS.z0 &&
						start.z <= BOUNDS.z1;
					if (!onGround) continue;
					walks++;
					const follow = createFollowCamera();
					let player = start;
					let last = follow.update(DT, player, aspect, cover, foot).target;
					const frames = Math.round(8 / (PACE * DT));
					// Walking in, then standing in the corner for two seconds.
					for (let frame = 0; frame < frames + 2 / DT; frame++) {
						const step = Math.min(frame + 1, frames) * PACE * DT;
						player = { x: start.x + way.x * step, z: start.z + way.z * step };
						const shot = follow.update(DT, player, aspect, cover, foot);
						const where = `into ${cx}, ${cz} at ${degrees}°, ${player.x.toFixed(2)}, ${player.z.toFixed(2)}`;
						const moved = Math.hypot(shot.target.x - last.x, shot.target.z - last.z);
						expect(moved, where).toBeLessThanOrEqual(PACE * DT + 1e-9);
						last = shot.target;
						// Their body's sides, as far across the screen from their middle as its radius, from
						// their feet to the top of their head, stay on screen.
						applyShot(camera, shot, aspect);
						const across = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
						const ground = groundHeight(player.x, player.z);
						for (const height of [ground, ground + AVATAR]) {
							for (const side of [-CLEARANCE, CLEARANCE]) {
								const edge = new Vector3(player.x, height, player.z)
									.addScaledVector(across, side)
									.project(camera);
								expect(Math.abs(edge.x), where).toBeLessThan(1);
								// Walking into the plaza's front corners, never under the bar or the card.
								if (height === ground) expect(edge.y, where).toBeGreaterThan(footEdge);
							}
						}
					}
					// Standing, it comes to rest where it should look.
					const goal = followShot(player, aspect, cover, foot).target;
					expect(last.x).toBeCloseTo(goal.x, 2);
					expect(last.z).toBeCloseTo(goal.z, 2);
				}
			}
			// Every corner, from a quarter turn of ways in.
			expect(walks).toBe(4 * 19);
		});
	}
});
