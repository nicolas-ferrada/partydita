import { describe, expect, it } from 'vitest';
import { runOf } from './run';
import type { Scene } from './runner';
import { APILA, apilaHanging, CUERDA_TANGLED, MICROGAME, type ApilaState, type Kind } from './sim';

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
});
