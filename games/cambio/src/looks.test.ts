import { describe, expect, it } from 'vitest';
import {
	APILA_BASE,
	APILA_GROUND,
	apilaLook,
	balloonAt,
	BIKE_FRONT,
	BOX_HEIGHT,
	bowOf,
	boxTop,
	carrilLook,
	cuerdaLook,
	estacionaLook,
	HANDS,
	HANG_TOP,
	inflaLook,
	LANE_Y,
	MOUTH,
	roadX,
	squashAt,
	turnAt,
} from './looks';
import {
	APILA,
	APILA_FELL,
	apilaHanging,
	CARRIL_CRASHED,
	CUERDA_PASSED,
	ESTACIONA,
	MICROGAME,
} from './sim';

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

	it("bring each obstacle to the bike's front as it reaches it, in its lane", () => {
		const start = MICROGAME.carril.init(1, 1, 10);
		const first = start.at[0] ?? 0;
		const at = { ...start, tick: first };
		const look = carrilLook(at, at, 0);
		expect(look).toMatchObject({ y: LANE_Y[0], lane: 0, riding: true, cleared: 0 });
		expect(look.count).toBe(start.at.length);
		expect(look.obstacles[0]).toMatchObject({ k: 0, x: BIKE_FRONT, lane: 0, hit: false });
		// Half a step earlier, it's a little ahead; none is drawn off the stage.
		expect(carrilLook(start, at, 0.5).obstacles[0]?.x).toBeGreaterThan(BIKE_FRONT);
		for (const { x } of carrilLook(start, start, 0).obstacles) expect(x).toBeLessThanOrEqual(360);
	});

	it('swerve the bike to the other lane over a few steps, and tip what it crashes into', () => {
		const start = MICROGAME.carril.init(1, 1, 10);
		const moved = MICROGAME.carril.step(start, ['down']);
		const swerving = carrilLook(start, moved, 0.5).y;
		expect(swerving).toBeLessThan(LANE_Y[0]);
		expect(swerving).toBeGreaterThan(LANE_Y[1]);
		const later = { ...moved, tick: moved.tick + 10 };
		expect(carrilLook(later, later, 0)).toMatchObject({ y: LANE_Y[1], lane: 1 });
		let state = start;
		while (!MICROGAME.carril.done(state)) state = MICROGAME.carril.step(state, []);
		expect(state.status).toBe(CARRIL_CRASHED);
		const crashed = carrilLook(state, state, 0);
		expect(crashed).toMatchObject({ crashed: true, riding: false });
		expect(crashed.obstacles.find((o) => o.hit)?.k).toBe(0);
	});

	it('hang the crate at the top as it comes in, then drop it from where it was let go', () => {
		const start = MICROGAME.apila.init(1, 1, 10);
		const look = apilaLook(start, start, 0);
		expect(look.box).toEqual({ x: look.trolley, y: HANG_TOP });
		expect(look.trolley).toBeCloseTo((start.side === 0 ? APILA.left : APILA.right) * 0.00036);
		expect(look).toMatchObject({ tower: [], fell: null, pressed: false, placed: 0, count: 3 });
		expect(look.width).toBeCloseTo(APILA.half * 2 * 0.00036);
		const dropped = MICROGAME.apila.step(start, ['down']);
		const falling = apilaLook(dropped, dropped, 0);
		expect(falling.pressed).toBe(true);
		expect(falling.box?.x).toBe(look.trolley);
		expect(falling.box?.y).toBeGreaterThan(HANG_TOP);
		expect(falling.box?.y).toBeLessThan(boxTop(1));
	});

	it('stack a crate let go over the base, and tumble one let go far off it', () => {
		const start = MICROGAME.apila.init(1, 1, 10);
		// Wait until the crate hangs over the base, then let it go.
		let state = start;
		while (Math.abs(apilaHanging(state, 0, 0, state.tick) - APILA.base) >= state.v) {
			state = MICROGAME.apila.step(state, []);
		}
		state = MICROGAME.apila.step(state, ['down']);
		while (state.falling > 0) state = MICROGAME.apila.step(state, []);
		const landed = apilaLook(state, state, 0);
		expect(landed.placed).toBe(1);
		expect(Math.abs((landed.tower[0] ?? 0) - APILA_BASE)).toBeLessThan(2);
		expect(landed.box).toBeNull();
		// Let go at once instead, far off the base: it falls off.
		let off = MICROGAME.apila.step(start, ['down']);
		while (!MICROGAME.apila.done(off)) off = MICROGAME.apila.step(off, []);
		expect(off.status).toBe(APILA_FELL);
		const fell = apilaLook(off, off, 0).fell;
		expect(fell?.y).toBe(boxTop(1));
		expect(fell?.side).toBe(start.side === 0 ? -1 : 1);
		expect(boxTop(1) + BOX_HEIGHT).toBeLessThan(APILA_GROUND);
	});
});
