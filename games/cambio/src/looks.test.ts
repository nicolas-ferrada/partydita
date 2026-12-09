import { describe, expect, it } from 'vitest';
import { cuerdaLook, estacionaLook, GROUND_Y, inflaLook, NOZZLE_Y, roadY, turnAt } from './looks';
import { MICROGAME } from './sim';

describe('the looks', () => {
	it('grow the balloon up from the nozzle, between two steps', () => {
		const start = MICROGAME.infla.init(1, 1, 10);
		const held = MICROGAME.infla.step(start, ['down']);
		const look = inflaLook(start, held, 0.5);
		expect(look.r).toBeGreaterThan(inflaLook(start, start, 0).r);
		expect(look.r).toBeLessThan(inflaLook(held, held, 0).r);
		expect(look.cy + look.r).toBeLessThanOrEqual(NOZZLE_Y);
		expect(look.held).toBe(true);
		expect(look.count).toBe(1);
	});

	it('drive the car up the road toward the space’s lines, which the far one ends', () => {
		const start = MICROGAME.estaciona.init(1, 1, 10);
		const look = estacionaLook(start, MICROGAME.estaciona.step(start, []), 1);
		expect(look.front).toBeLessThan(roadY(0));
		expect(look.far).toBeLessThan(look.near);
		expect(look.ahead).toBe(look.far);
	});

	it('turn the rope under the feet at each pass, and over the head halfway', () => {
		const passes = [60, 114, 168];
		expect(turnAt(passes, 60)).toBe(0);
		expect(turnAt(passes, 87)).toBeCloseTo(0.5);
		expect(turnAt(passes, 168)).toBe(0);
		expect(turnAt(passes, 33)).toBeCloseTo(0.5);
		const start = MICROGAME.cuerda.init(1, 1, 10);
		const at = { ...start, tick: start.passes[0] ?? 0 };
		const look = cuerdaLook(at, at, 0);
		expect(look.ropeY).toBeCloseTo(GROUND_Y);
		expect(look.front).toBe(true);
		expect(look.lift).toBe(0);
	});
});
