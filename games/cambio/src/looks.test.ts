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
	CLIFF_TOP,
	cuerdaLook,
	HANDS,
	HANG_TOP,
	HERO_AT,
	inflaLook,
	JUMPER_AT,
	LANE_Y,
	MOUTH,
	POST_TOP,
	puenteLook,
	saltoLook,
	squashAt,
	troncoLook,
	turnAt,
	WATER_Y,
} from './looks';
import {
	APILA,
	apilaHanging,
	apilaTop,
	HURT_TICKS,
	INFLA,
	MICROGAME,
	puenteEdge,
	puenteFit,
	saltoFit,
	saltoMid,
	TRONCO,
	type ApilaState,
	type InflaState,
	type Kind,
	type Playing,
	type PuenteState,
	type SaltoState,
	type TroncoState,
} from './sim';

/** Across the square, in its units, for each of the simulation's millionths of the stage. */
const ACROSS = 360 / 1_000_000;

/** How far off the middle of the crate below `dropAt` lets a crate go to have it cut. */
const OFF = 60_000;

/**
 * Apila from `state`, its next crate let go as it hangs `off` the middle of the tower's top, to a
 * step, and landed.
 */
function dropAt(state: ApilaState, off: number): ApilaState {
	let s = state;
	const over = (): boolean =>
		s.falling === 0 &&
		s.clock >= s.from &&
		Math.abs(apilaHanging(s, s.placed.length, s.from, s.clock) - apilaTop(s, s.clock) - off) < s.v;
	while (!over()) s = MICROGAME.apila.step(s, []);
	s = MICROGAME.apila.step(s, ['down']);
	while (s.falling > 0) s = MICROGAME.apila.step(s, []);
	return s;
}

/** `state` stepped by `game` with no input while `going`, never past a play's length. */
function stepWhile<S extends Playing>(
	game: { step(state: S, input: readonly Kind[]): S },
	state: S,
	going: (state: S) => boolean,
): S {
	let s = state;
	for (let k = 0; going(s); k += 1) {
		if (k > 420) throw new Error('It never comes.');
		s = game.step(s, []);
	}
	return s;
}

/** Infla from `state`: its balloon grown to `size` or just past it, and stopped there by a tap. */
const stopped = (state: InflaState, size: number): InflaState =>
	MICROGAME.infla.step(
		stepWhile(MICROGAME.infla, state, (s) => s.rest > 0 || s.size < size),
		['down'],
	);

/** El puente from `state`: its stick grown `length` long or just past it, and let fall by a tap. */
const dropped = (state: PuenteState, length: number): PuenteState =>
	MICROGAME.puente.step(
		stepWhile(MICROGAME.puente, state, (s) => s.rest > 0 || s.length < length),
		['down'],
	);

/** El puente from `state`, its stick let fall as it reaches the next cliff's middle, and landed. */
function crossed(state: PuenteState): PuenteState {
	const { n } = state;
	const middle = (state.lefts[n + 1] ?? 0) + (state.widths[n + 1] ?? 0) / 2;
	const stick = dropped(state, middle - puenteEdge(state, n));
	expect(puenteFit(state, n, stick.length)).toBe(0);
	return stepWhile(MICROGAME.puente, stick, (s) => s.n === n);
}

/** El salto from `state`: its jump charged `far` or just past it, and made by a tap. */
const leapt = (state: SaltoState, far: number): SaltoState =>
	MICROGAME.salto.step(
		stepWhile(MICROGAME.salto, state, (s) => s.rest > 0 || s.charge * s.r < far),
		['down'],
	);

/**
 * Clavar en el tronco from `state`: its next knife thrown `late` steps after it's in hand, and
 * landed, stuck or bounced off.
 */
function thrown(state: TroncoState, late: number): TroncoState {
	let s = state;
	while (s.hurt > 0 || s.wait > 0 || s.flying > 0) s = MICROGAME.tronco.step(s, []);
	for (let k = 0; k < late; k += 1) s = MICROGAME.tronco.step(s, []);
	s = MICROGAME.tronco.step(s, ['down']);
	while (s.flying > 0) s = MICROGAME.tronco.step(s, []);
	return s;
}

/** The first of `state`'s next throws that sticks, or with `bounce`, that bounces off. */
function throwTo(state: TroncoState, bounce = false): TroncoState {
	for (let late = 0; late < 300; late += 1) {
		const landed = thrown(state, late);
		if (bounce ? landed.hurt > 0 : landed.n > state.n) return landed;
	}
	throw new Error('No throw lands that way.');
}

describe('the looks', () => {
	it('grow the balloon up and out from its mouth, between two steps', () => {
		const start = MICROGAME.infla.init(1, 1, 10);
		const some = stepWhile(MICROGAME.infla, start, (s) => s.rest > 0 || s.size < 300_000);
		const more = MICROGAME.infla.step(some, []);
		const look = inflaLook(some, more, 0.5);
		expect(look.scale).toBeGreaterThan(inflaLook(some, some, 0).scale);
		expect(look.scale).toBeLessThan(inflaLook(more, more, 0).scale);
		expect(look.scale).toBeCloseTo((some.size + more.size) / 2 / INFLA.target);
		expect(look.target).toBe(1);
		expect(look.low).toBeLessThan(look.target);
		expect(look.high).toBeGreaterThan(look.target);
		for (const scale of [0.3, 1, 1.3]) {
			const balloon = balloonAt(scale);
			expect(balloon.cx).toBe(MOUTH.x);
			expect(balloon.cy + balloon.ry).toBeLessThanOrEqual(MOUTH.y);
		}
		expect(balloonAt(1)).toEqual({ cx: MOUTH.x, cy: 128, rx: 46, ry: 54 });
		expect(look).toMatchObject({ popped: false, flat: false, done: 0 });
	});

	it('bring the next balloon at its own size at once, never shrinking from the last', () => {
		const start = MICROGAME.infla.init(1, 1, 10);
		const last = stepWhile(MICROGAME.infla, start, (s) => s.size < (s.targets[0] ?? 0));
		const next = MICROGAME.infla.step(last, ['down']);
		expect(next.n).toBe(1);
		for (const alpha of [0, 0.5, 1]) {
			expect(inflaLook(last, next, alpha)).toMatchObject({
				done: 1,
				scale: INFLA.startHalf / INFLA.target,
			});
		}
	});

	it('burst a balloon left past its zone, and sag one stopped short of it, until the next comes', () => {
		const start = MICROGAME.infla.init(1, 1, 10);
		const left = stepWhile(MICROGAME.infla, start, (s) => s.hurt === 0);
		expect(inflaLook(left, left, 0)).toMatchObject({ popped: true, flat: false, done: 0 });
		expect(inflaLook(left, left, 0).scale).toBeGreaterThan(inflaLook(left, left, 0).high);
		const short = stopped(start, 450_000);
		expect(inflaLook(short, short, 0)).toMatchObject({ popped: false, flat: true, done: 0 });
		expect(inflaLook(short, short, 0).scale).toBeLessThan(inflaLook(short, short, 0).low);
		const again = stepWhile(MICROGAME.infla, short, (s) => s.hurt > 0);
		expect(inflaLook(short, again, 0.5)).toMatchObject({
			popped: false,
			flat: false,
			scale: INFLA.startHalf / INFLA.target,
		});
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
		const at = { ...start, clock: start.passes[0] ?? 0 };
		const look = cuerdaLook(at, at, 0);
		expect(look.controlY).toBeGreaterThan(HANDS.y);
		expect(look.front).toBe(true);
		expect(look.lift).toBe(0);
	});

	it('stretch the jumper in the air and squash it as it lands, then stand it up', () => {
		const start = MICROGAME.cuerda.init(1, 1, 10);
		expect(squashAt(start, 0)).toEqual({ x: 1, y: 1 });
		const up = MICROGAME.cuerda.step(start, ['down']);
		expect(squashAt(up, up.clock).y).toBeGreaterThan(1);
		expect(cuerdaLook(up, up, 0).lift).toBeGreaterThan(0);
		const landed = { ...up, up: 0, clock: up.jumpAt + up.airTicks };
		expect(squashAt(landed, landed.clock + 5).y).toBeLessThan(1);
		expect(squashAt(landed, landed.clock + 30)).toEqual({ x: 1, y: 1 });
	});

	it('land the jumper at once once the last pass is behind, never left hanging', () => {
		const start = MICROGAME.cuerda.init(1, 1, 10);
		const behind = { ...start, up: 10, next: start.passes.length };
		expect(cuerdaLook(behind, behind, 0)).toMatchObject({
			finished: true,
			tangled: false,
			lift: 0,
			squash: { x: 1, y: 1 },
		});
	});

	it('hold the rope at the feet it caught for a moment, then turn it on', () => {
		const start = MICROGAME.cuerda.init(1, 1, 10);
		const caught = stepWhile(MICROGAME.cuerda, start, (s) => s.hurt === 0);
		const look = cuerdaLook(caught, caught, 0);
		expect(look).toMatchObject({ tangled: true, finished: false, front: true, lift: 0 });
		const still = MICROGAME.cuerda.step(caught, []);
		expect(cuerdaLook(caught, still, 0.5).turn).toBe(look.turn);
		const on = MICROGAME.cuerda.step(
			stepWhile(MICROGAME.cuerda, caught, (s) => s.hurt > 0),
			[],
		);
		expect(cuerdaLook(on, on, 0).tangled).toBe(false);
		expect(cuerdaLook(on, on, 0).turn).toBeGreaterThan(look.turn);
	});

	it("bring each obstacle to the bike's front as it reaches it, in its lane", () => {
		const start = MICROGAME.carril.init(1, 1, 10);
		const first = start.at[0] ?? 0;
		const at = { ...start, clock: first };
		const look = carrilLook(at, at, 0);
		expect(look).toMatchObject({ y: LANE_Y[0], lane: 0, riding: true });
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
		const later = { ...moved, clock: moved.clock + 10 };
		expect(carrilLook(later, later, 0)).toMatchObject({ y: LANE_Y[1], lane: 1 });
		const crash = stepWhile(MICROGAME.carril, start, (s) => s.hurt === 0);
		const crashed = carrilLook(crash, crash, 0);
		expect(crashed).toMatchObject({ crashed: true, riding: false });
		expect(crashed.obstacles.find((o) => o.hit)?.k).toBe(0);
		// The road holds still, then rides on, nothing hit.
		const still = MICROGAME.carril.step(crash, []);
		expect(carrilLook(crash, still, 0.5).road).toBe(crashed.road);
		const on = stepWhile(MICROGAME.carril, crash, (s) => s.hurt > 0);
		expect(carrilLook(on, on, 0)).toMatchObject({ crashed: false, riding: true });
		expect(carrilLook(on, on, 0).obstacles.some((o) => o.hit)).toBe(false);
	});

	it('hang the crate at the top as it comes in, then drop it from where it was let go', () => {
		const start = MICROGAME.apila.init(1, 1, 10);
		const look = apilaLook(start, start, 0);
		const wide = APILA.width * ACROSS;
		expect(look.box).toEqual({ x: look.trolley, width: wide, y: HANG_TOP });
		expect(look.trolley).toBeCloseTo((start.side === 0 ? APILA.left : APILA.right) * ACROSS);
		expect(look).toMatchObject({ base: wide, tower: [], cut: null, fell: null, pressed: false });
		const dropped = MICROGAME.apila.step(start, ['down']);
		const falling = apilaLook(dropped, dropped, 0);
		expect(falling.pressed).toBe(true);
		expect(falling.box?.x).toBe(look.trolley);
		expect(falling.box?.y).toBeGreaterThan(HANG_TOP);
		expect(falling.box?.y).toBeLessThan(boxTop(1));
	});

	it('stack a crate let go right over the base, uncut, glowing', () => {
		const landed = dropAt(MICROGAME.apila.init(1, 1, 10), 0);
		const look = apilaLook(landed, landed, 0);
		expect(look.tower).toHaveLength(1);
		expect(Math.abs((look.tower[0]?.x ?? 0) - APILA_BASE)).toBeLessThan(2);
		expect(look.tower[0]?.width).toBeCloseTo(look.base);
		expect(look).toMatchObject({ box: null, cut: null, streak: 1 });
		// A second in a row: the streak grows, and the next crate is as wide.
		const again = dropAt(landed, 0);
		expect(apilaLook(again, again, 0)).toMatchObject({ cut: null, streak: 2 });
	});

	it('cut off what overhangs the crate below, drop it to the ground, and narrow the next', () => {
		const start = MICROGAME.apila.init(1, 1, 10);
		const landed = dropAt(start, OFF);
		expect(landed.cut).toBeGreaterThan(landed.perfect);
		const look = apilaLook(landed, landed, 0);
		const kept = (APILA.width - landed.cut) * ACROSS;
		expect(look.tower[0]?.width).toBeCloseTo(kept);
		expect(look.streak).toBe(0);
		// The piece: as wide as what was cut, off the base's right end, from where it landed to the
		// ground.
		expect(look.cut?.width).toBeCloseTo(landed.cut * ACROSS);
		expect(look.cut?.side).toBe(1);
		expect(look.cut?.x).toBeGreaterThan(APILA_BASE + look.base / 2);
		expect(look.cut?.y).toBe(boxTop(1));
		expect((look.cut?.y ?? 0) + BOX_HEIGHT + (look.cut?.drop ?? 0)).toBe(APILA_GROUND);
		// The next crate hangs as narrow as what stayed, until it's let go, which clears the piece.
		let next = landed;
		while (next.clock < next.from) next = MICROGAME.apila.step(next, []);
		expect(apilaLook(next, next, 0).box?.width).toBeCloseTo(kept);
		const dropped = MICROGAME.apila.step(next, ['down']);
		expect(apilaLook(dropped, dropped, 0).cut).toBeNull();
	});

	it('tumble a crate let go far off the tower to the ground beside it', () => {
		const start = MICROGAME.apila.init(1, 1, 10);
		let off = MICROGAME.apila.step(start, ['down']);
		off = stepWhile(MICROGAME.apila, off, (s) => s.hurt === 0);
		expect(apilaLook(off, off, 0).box).toBeNull();
		const fell = apilaLook(off, off, 0).fell;
		const side = start.side === 0 ? -1 : 1;
		expect(fell).toMatchObject({ y: boxTop(1), side, width: APILA.width * ACROSS });
		// At rest past the base's end, on its side.
		const end = APILA_BASE + (side * APILA.width * ACROSS) / 2;
		expect(side * ((fell?.rest ?? 0) - side * ((fell?.width ?? 0) / 2) - end)).toBeGreaterThan(0);
		expect(boxTop(1) + BOX_HEIGHT).toBeLessThan(APILA_GROUND);
		// Then the trolley goes back for another crate, which hangs from the same end as before.
		const back = stepWhile(MICROGAME.apila, off, (s) => s.hurt > 0);
		expect(apilaLook(back, back, 0)).toMatchObject({ fell: null, box: null, tower: [] });
		const next = stepWhile(MICROGAME.apila, back, (s) => s.clock < s.from);
		expect(apilaLook(next, next, 0).box?.x).toBeCloseTo(
			(start.side === 0 ? APILA.left : APILA.right) * ACROSS,
		);
	});

	it('stand the stick up from the hero’s edge as it grows, and lay it across as it falls', () => {
		const start = MICROGAME.puente.init(1, 1, 10);
		expect(puenteLook(start, start, 0)).toMatchObject({ stick: null, fell: null });
		const grown = stepWhile(MICROGAME.puente, start, (s) => s.length < 10 * s.v);
		const growing = puenteLook(grown, grown, 0);
		expect(growing).toMatchObject({ walking: false, stick: { x: HERO_AT, angle: 0 } });
		expect(growing.stick?.length).toBeCloseTo(10 * grown.v * ACROSS);
		// The hero's cliff ends where the stage keeps the hero.
		const own = growing.platforms.find(({ k }) => k === 0);
		expect((own?.x ?? 0) + (own?.width ?? 0)).toBeCloseTo(HERO_AT);
		const falling = MICROGAME.puente.step(MICROGAME.puente.step(grown, ['down']), []);
		const angle = puenteLook(falling, falling, 0).stick?.angle ?? 0;
		expect(angle).toBeGreaterThan(0);
		expect(angle).toBeLessThan(90);
	});

	it('walk the hero across a bridge that reaches, the world scrolling to keep it in place', () => {
		let state = crossed(MICROGAME.puente.init(1, 1, 10));
		expect(state.n).toBe(1);
		const look = puenteLook(state, state, 0);
		expect(look).toMatchObject({ walking: true, fell: null, stick: { angle: 90 } });
		// The bridge lies from the cliff behind, which slides away as the hero walks.
		const first = look.platforms.find(({ k }) => k === 1)?.x ?? 0;
		state = MICROGAME.puente.step(state, []);
		expect(puenteLook(state, state, 0).platforms.find(({ k }) => k === 1)?.x).toBeLessThan(first);
		while (state.walking > 0) state = MICROGAME.puente.step(state, []);
		const across = puenteLook(state, state, 0);
		const next = across.platforms.find(({ k }) => k === 1);
		expect(across).toMatchObject({ walking: false, stick: null });
		expect((next?.x ?? 0) + (next?.width ?? 0)).toBeCloseTo(HERO_AT);
	});

	it('walk the hero to the tip of a stick too short or too long, to fall, then stand it back', () => {
		const start = MICROGAME.puente.init(1, 1, 10);
		const gap = (start.lefts[1] ?? 0) - puenteEdge(start, 0);
		const short = stepWhile(MICROGAME.puente, dropped(start, gap / 3), (s) => s.hurt === 0);
		// Left to grow, it falls by itself past the next cliff.
		const long = stepWhile(MICROGAME.puente, start, (s) => s.hurt === 0);
		expect(puenteFit(short, 0, short.length)).toBe(-1);
		expect(puenteFit(long, 0, long.length)).toBe(1);
		for (const missed of [short, long]) {
			const look = puenteLook(missed, missed, 0);
			expect(look.fell?.walk).toBeCloseTo(missed.length * ACROSS);
			expect(look.stick).toMatchObject({ x: HERO_AT, angle: 90 });
			const back = stepWhile(MICROGAME.puente, missed, (s) => s.hurt > 0);
			expect(puenteLook(back, back, 0)).toMatchObject({ fell: null, stick: null, walking: false });
		}
		expect(CLIFF_TOP).toBeLessThan(300);
	});

	it('squash the jumper as its jump charges, more the longer, and mark each post’s middle', () => {
		const start = MICROGAME.salto.init(1, 1, 10);
		const look = saltoLook(start, start, 0);
		expect(look).toMatchObject({ lift: 0, squash: { x: 1, y: 1 }, on: 0, streak: 0, fell: null });
		expect(look.landing).toBeNull();
		const own = look.platforms.find(({ k }) => k === 0);
		expect(own?.mid).toBeCloseTo(JUMPER_AT);
		expect(look.perfect).toBeCloseTo(2 * start.perfect * ACROSS);
		const some = stepWhile(MICROGAME.salto, start, (s) => s.charge < 5);
		const more = stepWhile(MICROGAME.salto, some, (s) => s.charge < 25);
		const little = saltoLook(some, some, 0).squash.y;
		expect(little).toBeLessThan(1);
		expect(saltoLook(more, more, 0).squash.y).toBeLessThan(little);
	});

	it('show where a tap now would land, reaching over the next post alone', () => {
		const start = MICROGAME.salto.init(1, 1, 10);
		let state = stepWhile(MICROGAME.salto, start, (s) => s.rest > 0);
		let reached = 0;
		while (state.air === 0) {
			const { landing } = saltoLook(state, state, 0);
			const to = state.x + state.charge * state.r;
			expect(landing?.x).toBeCloseTo(JUMPER_AT + state.charge * state.r * ACROSS);
			expect(landing?.reaches).toBe(saltoFit(state, 0, to) === 0);
			if (landing?.reaches === true) reached += 1;
			state = MICROGAME.salto.step(state, []);
		}
		expect(reached).toBeGreaterThanOrEqual(18);
		// In the air, none.
		expect(saltoLook(state, state, 0).landing).toBeNull();
	});

	it('arc the jump to where it lands, stretched, and glow a perfect landing’s post', () => {
		const start = MICROGAME.salto.init(1, 1, 10);
		let state = leapt(start, saltoMid(start, 1) - start.x);
		for (let k = 0; k < start.airTicks / 2; k += 1) state = MICROGAME.salto.step(state, []);
		const up = saltoLook(state, state, 0);
		expect(up.lift).toBeGreaterThan(0);
		expect(up.squash.y).toBeGreaterThan(1);
		// The world follows the jumper: the post it left is behind it.
		expect(up.platforms.find(({ k }) => k === 0)?.mid).toBeLessThan(JUMPER_AT);
		while (state.air > 0) state = MICROGAME.salto.step(state, []);
		expect(state.n).toBe(1);
		const landed = saltoLook(state, state, 0);
		expect(landed).toMatchObject({ lift: 0, on: 1, streak: 1, fell: null });
		expect(
			Math.abs((landed.platforms.find(({ k }) => k === 1)?.mid ?? 0) - JUMPER_AT),
		).toBeLessThan(landed.perfect);
	});

	it('hop in place on a charge too weak to leave the post', () => {
		const start = MICROGAME.salto.init(1, 1, 10);
		const hop = leapt(start, 1);
		expect(hop.to).toBe(hop.x);
		let highest = 0;
		const landed = stepWhile(MICROGAME.salto, hop, (s) => {
			highest = Math.max(highest, saltoLook(s, s, 0).lift);
			return s.air > 0;
		});
		expect(highest).toBeGreaterThan(0);
		expect(highest).toBeLessThanOrEqual(10);
		expect(saltoLook(landed, landed, 0)).toMatchObject({ fell: null, lift: 0, on: 0 });
	});

	it('drop into the water where it fell, then bring back the post it jumped from', () => {
		const start = MICROGAME.salto.init(1, 1, 10);
		// Just past its own post's end: short of the next one.
		const out = (start.lefts[0] ?? 0) + (start.widths[0] ?? 0) - start.x + start.r;
		const before = stepWhile(MICROGAME.salto, leapt(start, out), (s) => s.air > 1);
		const fell = MICROGAME.salto.step(before, []);
		expect(fell.hurt).toBe(HURT_TICKS);
		const look = saltoLook(before, fell, 1);
		expect(look).toMatchObject({ lift: 0, landing: null });
		// The stage where it fell, the post it jumped from behind.
		expect(look.fell?.x).toBeCloseTo(JUMPER_AT);
		expect(look.platforms.find(({ k }) => k === 0)?.mid).toBeLessThan(JUMPER_AT);
		const last = stepWhile(MICROGAME.salto, fell, (s) => s.hurt > 1);
		const back = MICROGAME.salto.step(last, []);
		const own = (s: SaltoState): number =>
			saltoLook(s, s, 0).platforms.find(({ k }) => k === 0)?.mid ?? 0;
		expect(Math.abs(own(last) - JUMPER_AT)).toBeLessThan(6);
		expect(saltoLook(last, last, 0).fell?.x).toBeGreaterThan(JUMPER_AT);
		expect(own(back)).toBeCloseTo(JUMPER_AT);
		expect(saltoLook(back, back, 0).fell).toBeNull();
		expect(POST_TOP).toBeLessThan(WATER_Y);
	});

	it('turn the knives stuck in the log with it, from under it, those it came with not the player’s', () => {
		const start = MICROGAME.tronco.init(7, 2, 10);
		const look = troncoLook(start, start, 0);
		expect(look.knives).toHaveLength(start.obstacles);
		for (const [k, knife] of look.knives.entries()) {
			const angle = (((start.stuck[k] ?? 0) + start.rot) % TRONCO.turn) * (360 / TRONCO.turn);
			expect(knife).toMatchObject({ k, own: false });
			expect(knife.angle).toBeCloseTo(angle);
		}
		expect(look.turn).toBeCloseTo(start.rot * (360 / TRONCO.turn));
		expect(look.dir).toBe(start.dir);
		// Half a step on, the log and its knives have turned half as far as a step turns it, its way.
		const next = MICROGAME.tronco.step(start, []);
		const half = (start.dir * start.w * (360 / TRONCO.turn)) / 2;
		const between = troncoLook(start, next, 0.5);
		expect((between.turn - look.turn + 540) % 360).toBeCloseTo(180 + half);
		expect(
			((between.knives[0]?.angle ?? 0) - (look.knives[0]?.angle ?? 0) + 540) % 360,
		).toBeCloseTo(180 + half);
	});

	it('bring the next knife to the hand, send it back on a tap too early, and throw it up', () => {
		const start = MICROGAME.tronco.init(7, 1, 10);
		expect(troncoLook(start, start, 0)).toMatchObject({ hand: 0, flying: null });
		let state = start;
		for (let k = 0; k < 6; k += 1) state = MICROGAME.tronco.step(state, []);
		const coming = troncoLook(state, state, 0).hand;
		expect(coming).toBeGreaterThan(0);
		expect(coming).toBeLessThan(1);
		// A tap before it's there: back to the start of its wait, at once.
		const early = MICROGAME.tronco.step(state, ['down']);
		expect(troncoLook(state, early, 0.5).hand).toBeLessThan(coming);
		expect(early.flying).toBe(0);
		while (state.wait > 0) state = MICROGAME.tronco.step(state, []);
		expect(troncoLook(state, state, 0)).toMatchObject({ hand: 1, left: state.knives });
		const up = MICROGAME.tronco.step(state, ['down']);
		const flying = troncoLook(state, up, 0);
		expect(flying.hand).toBe(0);
		expect(flying.flying).toBeCloseTo(0);
		expect(troncoLook(state, up, 1).flying).toBeCloseTo(1 / up.flyTicks);
	});

	it('stick a knife where it lands, under the log, as the player’s, and one fewer left', () => {
		const start = MICROGAME.tronco.init(7, 1, 10);
		const stuck = throwTo(start);
		const look = troncoLook(stuck, stuck, 0);
		expect(look.knives).toHaveLength(start.obstacles + 1);
		expect(look.knives.at(-1)).toMatchObject({ own: true, angle: 0 });
		expect(look).toMatchObject({ flying: null, hand: 0, left: stuck.knives - 1, bounced: null });
	});

	it('bounce a knife off one already stuck, where it arrived, then bring the next to the hand', () => {
		const start = MICROGAME.tronco.init(7, 1, 10);
		const hit = throwTo(start, true);
		const look = troncoLook(hit, hit, 0);
		expect(look.bounced).toBeCloseTo((((hit.last + hit.rot) % TRONCO.turn) * 360) / TRONCO.turn);
		expect(look.knives).toHaveLength(start.obstacles);
		expect(look).toMatchObject({ flying: null, hand: 0, left: hit.knives });
		const next = stepWhile(MICROGAME.tronco, hit, (s) => s.hurt > 0 || s.wait > 0);
		expect(troncoLook(next, next, 0)).toMatchObject({ bounced: null, hand: 1, left: hit.knives });
	});

	it('turn the log the other way as each knife sticks, at level 3', () => {
		const start = MICROGAME.tronco.init(7, 3, 10);
		const stuck = throwTo(start);
		expect(troncoLook(stuck, stuck, 0).dir).toBe(-start.dir);
	});
});
