import { describe, expect, it } from 'vitest';
import {
	balloonAt,
	bowOf,
	cuerdaLook,
	estacionaLook,
	HANDS,
	inflaLook,
	MOUTH,
	roadX,
	squashAt,
	turnAt,
} from './looks';
import { CUERDA_PASSED, ESTACIONA, MICROGAME } from './sim';

describe('the looks', () => {
	it('grow the balloon up and out from its mouth, between two steps', () => {
		const start = MICROGAME.infla.init(1, 1, 10);
		const held = MICROGAME.infla.step(start, ['down']);
		const look = inflaLook(start, held, 0.5);
		expect(look.scale).toBeGreaterThan(inflaLook(start, start, 0).scale);
		expect(look.scale).toBeLessThan(inflaLook(held, held, 0).scale);
		expect(look.target).toBe(1);
		expect(look.low).toBeLessThan(look.target);
		expect(look.high).toBeGreaterThan(look.target);
		for (const scale of [0.3, 1, 1.3]) {
			const balloon = balloonAt(scale);
			expect(balloon.cx).toBe(MOUTH.x);
			expect(balloon.cy + balloon.ry).toBeLessThanOrEqual(MOUTH.y);
		}
		expect(balloonAt(1)).toEqual({ cx: MOUTH.x, cy: 128, rx: 46, ry: 54 });
		expect(look.held).toBe(true);
		expect(look.count).toBe(1);
	});

	it('drive the car along the road toward the space, the farthest one still on the stage', () => {
		const start = MICROGAME.estaciona.init(1, 1, 10);
		const look = estacionaLook(start, MICROGAME.estaciona.step(start, []), 1);
		expect(look.front).toBeGreaterThan(roadX(0));
		expect(look.near).toBeLessThan(look.mark);
		expect(look.mark).toBeLessThan(look.far);
		expect(look.speeding).toBe(true);
		expect(look.braking).toBe(false);
		const farthest = ESTACIONA.markMin + ESTACIONA.markStep * ESTACIONA.markSteps;
		expect(roadX(farthest + ESTACIONA.half)).toBeLessThanOrEqual(338);
	});

	it('brake the car, then stop it, no longer braking', () => {
		let state = MICROGAME.estaciona.init(1, 1, 10);
		state = MICROGAME.estaciona.step(state, ['down']);
		expect(estacionaLook(state, state, 0)).toMatchObject({ braking: true, speeding: false });
		while (!MICROGAME.estaciona.done(state)) state = MICROGAME.estaciona.step(state, []);
		expect(estacionaLook(state, state, 0)).toMatchObject({ braking: false, speeding: false });
	});

	it('turn the rope under the feet at each pass, and over the head halfway', () => {
		const passes = [60, 114, 168];
		expect(turnAt(passes, 60)).toBe(0);
		expect(turnAt(passes, 87)).toBeCloseTo(0.5);
		expect(turnAt(passes, 168)).toBe(0);
		expect(turnAt(passes, 33)).toBeCloseTo(0.5);
		expect(bowOf(0)).toBe(1);
		expect(bowOf(0.5)).toBe(-3);
		expect(bowOf(0.25)).toBe(-1);
		const start = MICROGAME.cuerda.init(1, 1, 10);
		const at = { ...start, tick: start.passes[0] ?? 0 };
		const look = cuerdaLook(at, at, 0);
		expect(look.controlY).toBeGreaterThan(HANDS.y);
		expect(look.front).toBe(true);
		expect(look.lift).toBe(0);
	});

	it('stretch the jumper in the air and squash it as it lands, then stand it up', () => {
		const start = MICROGAME.cuerda.init(1, 1, 10);
		expect(squashAt(start, 0)).toEqual({ x: 1, y: 1 });
		const up = MICROGAME.cuerda.step(start, ['down']);
		expect(squashAt(up, up.tick).y).toBeGreaterThan(1);
		expect(cuerdaLook(up, up, 0).lift).toBeGreaterThan(0);
		const landed = { ...up, up: 0, tick: up.jumpAt + up.airTicks };
		expect(squashAt(landed, landed.tick + 5).y).toBeLessThan(1);
		expect(squashAt(landed, landed.tick + 30)).toEqual({ x: 1, y: 1 });
	});

	it('land the jumper at once on the last pass, to jump for joy', () => {
		const start = MICROGAME.cuerda.init(1, 1, 10);
		const cleared = { ...start, up: 10, status: CUERDA_PASSED };
		expect(cuerdaLook(cleared, cleared, 0)).toMatchObject({
			passed: true,
			lift: 0,
			squash: { x: 1, y: 1 },
		});
	});
});
