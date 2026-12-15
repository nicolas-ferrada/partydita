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
	APILA_FELL,
	apilaHanging,
	apilaTop,
	CARRIL_CRASHED,
	CUERDA_CLEARED,
	INFLA,
	INFLA_PLAYING,
	MICROGAME,
	PUENTE_SHORT,
	puenteEdge,
	puenteFit,
	SALTO_FELL,
	saltoMid,
	TRONCO,
	TRONCO_HIT,
	type ApilaState,
	type PuenteState,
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
		s.tick >= s.from &&
		Math.abs(apilaHanging(s, s.placed.length, s.from, s.tick) - apilaTop(s, s.tick) - off) < s.v;
	while (!over()) {
		if (MICROGAME.apila.done(s)) throw new Error('Apila ended before its crate hung there.');
		s = MICROGAME.apila.step(s, []);
	}
	s = MICROGAME.apila.step(s, ['down']);
	while (s.falling > 0) s = MICROGAME.apila.step(s, []);
	return s;
}

/** El puente from `state`, held for as long as the stick takes to reach the next cliff's middle. */
function crossed(state: PuenteState): PuenteState {
	const { n } = state;
	const middle = (state.lefts[n + 1] ?? 0) + (state.widths[n + 1] ?? 0) / 2;
	const ticks = Math.round((middle - puenteEdge(state, n)) / state.v);
	expect(puenteFit(state, n, ticks * state.v)).toBe(0);
	let s = MICROGAME.puente.step(state, ['down']);
	for (let k = 1; k < ticks; k += 1) s = MICROGAME.puente.step(s, []);
	s = MICROGAME.puente.step(s, ['up']);
	while (s.n === n && !MICROGAME.puente.done(s)) s = MICROGAME.puente.step(s, []);
	return s;
}

/**
 * Clavar en el tronco from `state`: its next knife thrown `late` steps after it's in hand, and
 * landed, stuck or bounced off.
 */
function thrown(state: TroncoState, late: number): TroncoState {
	let s = state;
	while (s.wait > 0 || s.flying > 0) s = MICROGAME.tronco.step(s, []);
	for (let k = 0; k < late; k += 1) s = MICROGAME.tronco.step(s, []);
	s = MICROGAME.tronco.step(s, ['down']);
	while (s.flying > 0) s = MICROGAME.tronco.step(s, []);
	return s;
}

/** The first of `state`'s next throws that sticks, or with `bounce`, that bounces off. */
function throwTo(state: TroncoState, bounce = false): TroncoState {
	for (let late = 0; late < 300; late += 1) {
		const landed = thrown(state, late);
		if (bounce ? landed.status === TRONCO_HIT : landed.n > state.n) return landed;
	}
	throw new Error('No throw lands that way.');
}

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
		expect(look.count).toBe(INFLA.most);
	});

	it('bring the balloons past the goal half blown up, as the simulation does', () => {
		const start = MICROGAME.infla.init(1, 1, 10);
		// Held until the balloon is in its outline's zone, then let go: the goal's one balloon.
		let state = MICROGAME.infla.step(start, ['down']);
		while (state.size < (state.targets[0] ?? 0)) state = MICROGAME.infla.step(state, []);
		state = MICROGAME.infla.step(state, ['up']);
		expect(state.status).toBe(INFLA_PLAYING);
		expect(inflaLook(state, state, 0)).toMatchObject({
			done: 1,
			scale: INFLA.startHalf / INFLA.target,
		});
	});

	it('draw the good zone the simulation has at the block’s speed, wider past ×1.5', () => {
		const slow = MICROGAME.infla.init(1, 1, 10);
		const fast = MICROGAME.infla.init(1, 1, 20);
		const zone = ({ low, high }: { low: number; high: number }) => high - low;
		expect(zone(inflaLook(fast, fast, 0))).toBeGreaterThan(zone(inflaLook(slow, slow, 0)));
		expect(inflaLook(fast, fast, 0).high).toBeCloseTo(1 + fast.band / INFLA.target);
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

	it('land the jumper at once on the last pass, past the goal, to jump for joy', () => {
		const start = MICROGAME.cuerda.init(1, 1, 10);
		const cleared = { ...start, up: 10, status: CUERDA_CLEARED };
		expect(cuerdaLook(cleared, cleared, 0)).toMatchObject({
			finished: true,
			lift: 0,
			squash: { x: 1, y: 1 },
		});
	});

	it("bring each obstacle to the bike's front as it reaches it, in its lane", () => {
		const start = MICROGAME.carril.init(1, 1, 10);
		const first = start.at[0] ?? 0;
		const at = { ...start, tick: first };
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
		while (next.tick < next.from) next = MICROGAME.apila.step(next, []);
		expect(apilaLook(next, next, 0).box?.width).toBeCloseTo(kept);
		const dropped = MICROGAME.apila.step(next, ['down']);
		expect(apilaLook(dropped, dropped, 0).cut).toBeNull();
	});

	it('tumble a crate let go far off the tower to the ground beside it', () => {
		const start = MICROGAME.apila.init(1, 1, 10);
		let off = MICROGAME.apila.step(start, ['down']);
		while (!MICROGAME.apila.done(off)) off = MICROGAME.apila.step(off, []);
		expect(off.status).toBe(APILA_FELL);
		const fell = apilaLook(off, off, 0).fell;
		const side = start.side === 0 ? -1 : 1;
		expect(fell).toMatchObject({ y: boxTop(1), side, width: APILA.width * ACROSS });
		// At rest past the base's end, on its side.
		const end = APILA_BASE + (side * APILA.width * ACROSS) / 2;
		expect(side * ((fell?.rest ?? 0) - side * ((fell?.width ?? 0) / 2) - end)).toBeGreaterThan(0);
		expect(boxTop(1) + BOX_HEIGHT).toBeLessThan(APILA_GROUND);
	});

	it('stand the stick up from the hero’s edge as it grows, and lay it across as it falls', () => {
		const start = MICROGAME.puente.init(1, 1, 10);
		expect(puenteLook(start, start, 0)).toMatchObject({ stick: null, held: false, fell: null });
		let state = MICROGAME.puente.step(start, ['down']);
		for (let k = 0; k < 10; k += 1) state = MICROGAME.puente.step(state, []);
		const growing = puenteLook(state, state, 0);
		expect(growing).toMatchObject({ held: true, stick: { x: HERO_AT, angle: 0 } });
		expect(growing.stick?.length).toBeCloseTo(11 * state.v * ACROSS);
		// The hero's cliff ends where the stage keeps the hero.
		const own = growing.platforms.find(({ k }) => k === 0);
		expect((own?.x ?? 0) + (own?.width ?? 0)).toBeCloseTo(HERO_AT);
		state = MICROGAME.puente.step(state, ['up']);
		state = MICROGAME.puente.step(state, []);
		const angle = puenteLook(state, state, 0).stick?.angle ?? 0;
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
		expect(across.walking).toBe(false);
		expect((next?.x ?? 0) + (next?.width ?? 0)).toBeCloseTo(HERO_AT);
	});

	it('walk the hero to the tip of a stick too short, to fall', () => {
		let state = MICROGAME.puente.step(MICROGAME.puente.init(1, 1, 10), ['down']);
		state = MICROGAME.puente.step(state, ['up']);
		while (!MICROGAME.puente.done(state)) state = MICROGAME.puente.step(state, []);
		expect(state.status).toBe(PUENTE_SHORT);
		const look = puenteLook(state, state, 0);
		expect(look.fell?.walk).toBeCloseTo(state.length * ACROSS);
		expect(look.stick).toMatchObject({ x: HERO_AT, angle: 90 });
		expect(CLIFF_TOP).toBeLessThan(300);
	});

	it('squash the jumper as it charges, more the longer, and mark each post’s middle', () => {
		const start = MICROGAME.salto.init(1, 1, 10);
		const look = saltoLook(start, start, 0);
		expect(look).toMatchObject({ lift: 0, squash: { x: 1, y: 1 }, on: 0, streak: 0, fell: false });
		const own = look.platforms.find(({ k }) => k === 0);
		expect(own?.mid).toBeCloseTo(JUMPER_AT);
		expect(look.perfect).toBeCloseTo(2 * start.perfect * ACROSS);
		let state = MICROGAME.salto.step(start, ['down']);
		const little = saltoLook(state, state, 0).squash.y;
		for (let k = 0; k < 20; k += 1) state = MICROGAME.salto.step(state, []);
		const more = saltoLook(state, state, 0).squash.y;
		expect(little).toBeLessThan(1);
		expect(more).toBeLessThan(little);
	});

	it('arc the jump to where it lands, stretched, and glow a perfect landing’s post', () => {
		const start = MICROGAME.salto.init(1, 1, 10);
		const charge = Math.round((saltoMid(start, 1) - start.x) / start.r);
		let state = MICROGAME.salto.step(start, ['down']);
		for (let k = 1; k < charge; k += 1) state = MICROGAME.salto.step(state, []);
		state = MICROGAME.salto.step(state, ['up']);
		for (let k = 0; k < state.air / 2; k += 1) state = MICROGAME.salto.step(state, []);
		const up = saltoLook(state, state, 0);
		expect(up.lift).toBeGreaterThan(0);
		expect(up.squash.y).toBeGreaterThan(1);
		// The world follows the jumper: the post it left is behind it.
		expect(up.platforms.find(({ k }) => k === 0)?.mid).toBeLessThan(JUMPER_AT);
		while (state.air > 0) state = MICROGAME.salto.step(state, []);
		expect(state.n).toBe(1);
		const landed = saltoLook(state, state, 0);
		expect(landed).toMatchObject({ lift: 0, on: 1, streak: 1, fell: false });
		expect(
			Math.abs((landed.platforms.find(({ k }) => k === 1)?.mid ?? 0) - JUMPER_AT),
		).toBeLessThan(landed.perfect);
	});

	it('hop in place on a charge too weak to leave the post, and drop into the water off it', () => {
		const start = MICROGAME.salto.init(1, 1, 10);
		let hop = MICROGAME.salto.step(start, ['down']);
		hop = MICROGAME.salto.step(hop, ['up']);
		expect(hop.to).toBe(hop.x);
		const low = saltoLook(hop, hop, 0).lift;
		expect(low).toBeGreaterThan(0);
		expect(low).toBeLessThanOrEqual(10);
		// Charged just past its own post's end: short of the next one, into the water.
		const out = Math.ceil(((start.lefts[0] ?? 0) + (start.widths[0] ?? 0) - start.x) / start.r) + 1;
		let state = MICROGAME.salto.step(start, ['down']);
		for (let k = 1; k < out; k += 1) state = MICROGAME.salto.step(state, []);
		state = MICROGAME.salto.step(state, ['up']);
		while (!MICROGAME.salto.done(state)) state = MICROGAME.salto.step(state, []);
		expect(state.status).toBe(SALTO_FELL);
		expect(saltoLook(state, state, 0)).toMatchObject({ fell: true, lift: 0 });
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

	it('bounce a knife off one already stuck, where it arrived, the run over', () => {
		const start = MICROGAME.tronco.init(7, 1, 10);
		const hit = throwTo(start, true);
		const look = troncoLook(hit, hit, 0);
		expect(look.bounced).toBeCloseTo((((hit.last + hit.rot) % TRONCO.turn) * 360) / TRONCO.turn);
		expect(look.knives).toHaveLength(start.obstacles);
		expect(look).toMatchObject({ flying: null, hand: 0, left: hit.knives });
	});

	it('turn the log the other way as each knife sticks, at level 3', () => {
		const start = MICROGAME.tronco.init(7, 3, 10);
		const stuck = throwTo(start);
		expect(troncoLook(stuck, stuck, 0).dir).toBe(-start.dir);
	});
});
