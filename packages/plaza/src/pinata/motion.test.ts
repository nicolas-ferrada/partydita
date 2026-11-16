import { describe, expect, it } from 'vitest';
import { PINATA, STAGE } from '../layout';
import { createRandom } from '../random';
import {
	burst,
	CANDY_REST,
	FLAKE_REST,
	floorAt,
	HANG_SECONDS,
	hangScale,
	isOut,
	MOST_LEAN,
	pieceSize,
	piecePool,
	pointsLeft,
	PUSH,
	SPIN,
	REACH,
	stepPieces,
	stillSway,
	swayHit,
	swayStep,
	withinReach,
	type Piece,
} from './motion';

/** Runs `step` for `seconds` at 60 frames a second. */
const run = (seconds: number, step: (dt: number) => void): void => {
	for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60);
};

describe('the sway', () => {
	it('swings away from whoever hits it', () => {
		const fromLeft = stillSway();
		swayHit(fromLeft, { x: PINATA.x - 1, z: PINATA.z });
		expect(fromLeft.vx).toBeCloseTo(PUSH);
		expect(fromLeft.vz).toBeCloseTo(0);
		expect(fromLeft.vturn).toBe(SPIN);
		const fromFront = stillSway();
		swayHit(fromFront, { x: PINATA.x, z: PINATA.z + 1 });
		expect(fromFront.vz).toBeCloseTo(-PUSH);
		expect(fromFront.vx).toBeCloseTo(0);
		const fromRight = stillSway();
		swayHit(fromRight, { x: PINATA.x + 1, z: PINATA.z });
		expect(fromRight.vturn).toBe(-SPIN);
	});

	it('swings toward the plaza’s front from right under it, or from nowhere known', () => {
		for (const from of [{ x: PINATA.x, z: PINATA.z }, null]) {
			const sway = stillSway();
			swayHit(sway, from);
			expect(sway.vz).toBeCloseTo(PUSH);
			expect(sway.vx).toBe(0);
		}
	});

	it('swings out and back, and dies down within a few seconds', () => {
		const sway = stillSway();
		swayHit(sway, { x: PINATA.x - 1, z: PINATA.z });
		let most = 0;
		let crossed = false;
		run(1.5, (dt) => {
			swayStep(sway, dt);
			most = Math.max(most, sway.x);
			if (sway.x < 0) crossed = true;
		});
		expect(most).toBeGreaterThan(0.2);
		expect(most).toBeLessThan(0.45);
		expect(crossed).toBe(true);
		run(10, (dt) => swayStep(sway, dt));
		expect(Math.abs(sway.x)).toBeLessThan(0.02);
		expect(Math.abs(sway.turn)).toBeLessThan(0.02);
	});

	it('never leans past its most, however many hits come at once, nor on a slow frame', () => {
		const sway = stillSway();
		for (let i = 0; i < 20; i++) swayHit(sway, { x: PINATA.x, z: PINATA.z - 1 });
		swayStep(sway, 5);
		expect(Math.abs(sway.z)).toBeLessThanOrEqual(MOST_LEAN);
		run(2, (dt) => {
			swayStep(sway, dt);
			expect(Math.abs(sway.z)).toBeLessThanOrEqual(MOST_LEAN);
		});
	});

	it('holds still with nothing to swing it', () => {
		const sway = stillSway();
		run(3, (dt) => swayStep(sway, dt));
		expect(sway).toEqual(stillSway());
	});
});

describe('pointsLeft', () => {
	it('keeps every point whole, and the last until it breaks', () => {
		expect(pointsLeft(0, 10, 7)).toBe(7);
		expect(pointsLeft(9, 10, 7)).toBe(1);
		expect(pointsLeft(10, 10, 7)).toBe(1);
		expect(pointsLeft(1, 1, 7)).toBe(1);
	});

	it('loses them as the hits come, never one back', () => {
		for (const of of [1, 2, 7, 10, 25]) {
			let last = 7;
			for (let hits = 0; hits < of; hits++) {
				const left = pointsLeft(hits, of, 7);
				expect(left).toBeLessThanOrEqual(last);
				expect(left).toBeGreaterThanOrEqual(1);
				last = left;
			}
		}
		expect(pointsLeft(5, 10, 6)).toBe(3);
	});

	it('draws a count it can’t read as a whole one', () => {
		expect(pointsLeft(3, 0, 7)).toBe(7);
		expect(pointsLeft(-1, 10, 7)).toBe(7);
		expect(pointsLeft(Number.NaN, 10, 7)).toBe(7);
	});
});

describe('withinReach', () => {
	it('is within a step or two of the spot it hangs over', () => {
		expect(withinReach(PINATA.x, PINATA.z)).toBe(true);
		expect(withinReach(PINATA.x + REACH - 0.01, PINATA.z)).toBe(true);
		expect(withinReach(PINATA.x, PINATA.z + REACH + 0.01)).toBe(false);
	});
});

describe('floorAt', () => {
	it('is the stage’s deck over it, and the paving elsewhere or under the deck’s height', () => {
		expect(floorAt(STAGE.cx, (STAGE.zb + STAGE.zf) / 2, 2)).toBe(STAGE.h);
		expect(floorAt(STAGE.cx, (STAGE.zb + STAGE.zf) / 2, 0.2)).toBe(0);
		expect(floorAt(PINATA.x, PINATA.z, 2)).toBe(0);
	});
});

describe('the pieces', () => {
	const at = { x: PINATA.x, y: 1.9, z: PINATA.z };
	const pool = (kind: Piece['kind'], count: number) => piecePool(kind, count, createRandom(1));

	it('come out of the piñata, fall, and rest on the ground until they’re done', () => {
		const random = createRandom(7);
		const candies = pool('candy', 12);
		const flakes = pool('confetti', 30);
		expect(burst(candies, 12, at, random, false)).toBe(12);
		expect(burst(flakes, 30, at, random, false)).toBe(30);
		let longest = 0;
		let t = 0;
		for (;;) {
			const candiesOut = stepPieces(candies, 1 / 60);
			const flakesOut = stepPieces(flakes, 1 / 60);
			if (!candiesOut && !flakesOut) break;
			t += 1 / 60;
			for (const piece of [...candies, ...flakes]) {
				if (!isOut(piece)) continue;
				const rest = piece.kind === 'candy' ? CANDY_REST : FLAKE_REST;
				expect(piece.y).toBeGreaterThanOrEqual(rest - 1e-9);
				expect(Math.hypot(piece.x - at.x, piece.z - at.z)).toBeLessThan(4);
			}
			longest = t;
			if (t > 10) break;
		}
		expect(longest).toBeGreaterThan(3);
		expect(longest).toBeLessThan(5.2);
		for (const piece of [...candies, ...flakes]) expect(isOut(piece)).toBe(false);
	});

	it('rest still once they land', () => {
		const candies = pool('candy', 6);
		burst(candies, 6, at, createRandom(3), false);
		run(2.5, (dt) => stepPieces(candies, dt));
		for (const piece of candies) {
			expect(piece.y).toBeCloseTo(CANDY_REST);
			expect([piece.vx, piece.vy, piece.vz, piece.spin]).toEqual([0, 0, 0, 0]);
		}
	});

	it('send no more than the pool holds free, and reuse those that are done', () => {
		const random = createRandom(5);
		const flakes = pool('confetti', 10);
		expect(burst(flakes, 4, at, random, false)).toBe(4);
		expect(burst(flakes, 20, at, random, false)).toBe(6);
		expect(burst(flakes, 1, at, random, false)).toBe(0);
		run(4, (dt) => stepPieces(flakes, dt));
		expect(burst(flakes, 3, at, random, false)).toBe(3);
	});

	it('lie still at once, with less motion, and shrink away only at their life’s end', () => {
		const candies = pool('candy', 5);
		burst(candies, 5, at, createRandom(9), true);
		for (const piece of candies) {
			expect(piece.y).toBeCloseTo(CANDY_REST);
			expect(pieceSize(piece)).toBe(1);
		}
		const before = candies.map(({ x, z }) => [x, z]);
		run(1, (dt) => stepPieces(candies, dt));
		expect(candies.map(({ x, z }) => [x, z])).toEqual(before);
		const [first] = candies;
		if (!first) throw new Error('No candy');
		first.age = first.life - 0.1;
		expect(pieceSize(first)).toBeCloseTo(0.25);
		first.age = first.life;
		expect(pieceSize(first)).toBe(0);
	});

	it('play the same from the same chance', () => {
		const a = pool('candy', 8);
		const b = pool('candy', 8);
		burst(a, 8, at, createRandom(11), false);
		burst(b, 8, at, createRandom(11), false);
		run(1, (dt) => {
			stepPieces(a, dt);
			stepPieces(b, dt);
		});
		expect(a).toEqual(b);
	});
});

describe('hangScale', () => {
	it('rolls a new piñata down from nothing, a little past whole and back, and holds it whole', () => {
		expect(hangScale(0)).toBeCloseTo(0);
		let most = 0;
		for (let t = 0; t < HANG_SECONDS; t += 0.01) most = Math.max(most, hangScale(t));
		expect(most).toBeGreaterThan(1);
		expect(most).toBeLessThan(1.15);
		expect(hangScale(HANG_SECONDS)).toBe(1);
		expect(hangScale(10)).toBe(1);
		expect(hangScale(Number.NaN)).toBe(1);
	});
});
