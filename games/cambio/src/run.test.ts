import { describe, expect, it } from 'vitest';
import { runOf } from './run';
import type { Scene } from './runner';
import {
	APILA,
	apilaHanging,
	BAJAR_BROKE,
	CUERDA_TANGLED,
	MICROGAME,
	PUENTE_SHORT,
	SALTO_FELL,
	TRONCO_HIT,
	type ApilaState,
	type BajarState,
	type Kind,
	type PuenteState,
	type SaltoState,
	type TroncoState,
} from './sim';

/** Apila from its start, each box let go as it hangs over the tower's top, `boxes` of them. */
function stack(boxes: number): ApilaState {
	let state = MICROGAME.apila.init(1, 1, 10);
	while (state.placed.length < boxes && !MICROGAME.apila.done(state)) {
		const k = state.placed.length;
		const top = k === 0 ? APILA.base : (state.placed[k - 1] ?? APILA.base);
		const over =
			state.falling === 0 &&
			state.tick >= state.from &&
			Math.abs(apilaHanging(state, k, state.from, state.tick) - top) < state.v;
		const input: Kind[] = over ? ['down'] : [];
		state = MICROGAME.apila.step(state, input);
	}
	return state;
}

const apila = (state: ApilaState): Scene => ({ id: 'apila', state, before: state });

describe('runOf', () => {
	it('gives the goal to clear, and nothing cleared at the start', () => {
		const start = MICROGAME.apila.init(1, 1, 10);
		expect(runOf(apila(start))).toEqual({
			goal: APILA.goal,
			cleared: 0,
			extra: 0,
			met: false,
			missed: false,
			streak: 0,
		});
		const infla = MICROGAME.infla.init(1, 3, 10);
		expect(runOf({ id: 'infla', state: infla, before: infla }).goal).toBe(2);
	});

	it('meets the goal with its last moment, and counts each one past it as a point', () => {
		expect(runOf(apila(stack(APILA.goal - 1)))).toMatchObject({ met: false, extra: 0 });
		const met = stack(APILA.goal);
		expect(MICROGAME.apila.done(met)).toBe(false);
		expect(runOf(apila(met))).toMatchObject({ cleared: 3, met: true, extra: 0 });
		expect(runOf(apila(stack(APILA.goal + 1)))).toMatchObject({ cleared: 4, met: true, extra: 1 });
	});

	it('tells a run that ended on a miss past the goal, which still met it', () => {
		// The goal's boxes on the tower, then the next one let go at once, far off it.
		let state = stack(APILA.goal);
		while (state.tick < state.from) state = MICROGAME.apila.step(state, []);
		state = MICROGAME.apila.step(state, ['down']);
		while (!MICROGAME.apila.done(state)) state = MICROGAME.apila.step(state, []);
		expect(runOf(apila(state))).toMatchObject({ met: true, extra: 0, missed: true });
		expect(MICROGAME.apila.outcome(state)).toMatchObject({ passed: true, extra: 0 });
	});

	it('tells a miss before the goal from the end of the time', () => {
		let crashed = MICROGAME.carril.init(1, 1, 10);
		while (!MICROGAME.carril.done(crashed)) crashed = MICROGAME.carril.step(crashed, []);
		expect(runOf({ id: 'carril', state: crashed, before: crashed })).toMatchObject({
			met: false,
			missed: true,
		});
		let idle = MICROGAME.infla.init(1, 1, 10);
		for (let tick = 0; tick < MICROGAME.infla.ticks(1, 10); tick += 1) {
			idle = MICROGAME.infla.step(idle, []);
		}
		expect(runOf({ id: 'infla', state: idle, before: idle })).toMatchObject({
			met: false,
			missed: false,
		});
		const tangled = { ...MICROGAME.cuerda.init(1, 1, 10), status: CUERDA_TANGLED };
		expect(runOf({ id: 'cuerda', state: tangled, before: tangled }).missed).toBe(true);
	});

	it('counts the perfects in a row where the microgame does, and none elsewhere', () => {
		// Each crate let go right over the tower's top is perfect.
		expect(runOf(apila(stack(2))).streak).toBe(2);
		const cuerda = MICROGAME.cuerda.init(1, 1, 10);
		expect(runOf({ id: 'cuerda', state: cuerda, before: cuerda }).streak).toBe(0);
		const salto: SaltoState = { ...MICROGAME.salto.init(1, 1, 10), n: 1, streak: 3 };
		expect(runOf({ id: 'salto', state: salto, before: salto })).toMatchObject({
			goal: 1,
			cleared: 1,
			met: true,
			streak: 3,
		});
	});

	it('counts the gaps crossed and the posts reached, a stick short or a fall a miss', () => {
		const start = MICROGAME.puente.init(1, 1, 10);
		const crossed: PuenteState = { ...start, n: 3 };
		expect(runOf({ id: 'puente', state: crossed, before: crossed })).toMatchObject({
			goal: 1,
			extra: 2,
			missed: false,
		});
		// A tap is a stick shorter than any gap.
		let short = MICROGAME.puente.step(start, ['down', 'up']);
		while (!MICROGAME.puente.done(short)) short = MICROGAME.puente.step(short, []);
		expect(short.status).toBe(PUENTE_SHORT);
		expect(runOf({ id: 'puente', state: short, before: short })).toMatchObject({
			met: false,
			missed: true,
		});
		const fell: SaltoState = { ...MICROGAME.salto.init(1, 1, 10), status: SALTO_FELL };
		expect(runOf({ id: 'salto', state: fell, before: fell }).missed).toBe(true);
	});

	it('counts the knives stuck and the black rings broken through, a bounce or a break a miss', () => {
		const tronco: TroncoState = { ...MICROGAME.tronco.init(1, 1, 10), n: 3 };
		expect(runOf({ id: 'tronco', state: tronco, before: tronco })).toMatchObject({
			goal: 2,
			cleared: 3,
			extra: 1,
			met: true,
			missed: false,
			streak: 0,
		});
		const bounced: TroncoState = { ...tronco, n: 1, status: TRONCO_HIT };
		expect(runOf({ id: 'tronco', state: bounced, before: bounced })).toMatchObject({
			met: false,
			missed: true,
		});
		const bajar: BajarState = { ...MICROGAME.bajar.init(1, 1, 10), n: 2 };
		expect(runOf({ id: 'bajar', state: bajar, before: bajar })).toMatchObject({
			goal: 2,
			extra: 0,
			met: true,
			missed: false,
		});
		// Broken past the goal: the run ends, the goal still met.
		const broke: BajarState = { ...bajar, n: 4, status: BAJAR_BROKE };
		expect(runOf({ id: 'bajar', state: broke, before: broke })).toMatchObject({
			extra: 2,
			met: true,
			missed: true,
		});
	});
});
