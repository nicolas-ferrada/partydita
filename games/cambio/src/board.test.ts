import { describe, expect, it } from 'vitest';
import { createBoard } from './board';
import { hashOf, MAX_EVENTS, MICROGAME, parseLog, run, type Level, type MicrogameId } from './sim';
import vectors from './sim/vectors.json';

describe('a board', () => {
	it('logs each input at its step from the play’s start', () => {
		const board = createBoard('infla', 7, 1, 10);
		board.start(false);
		board.input('down', 10.9);
		board.input('up', 40);
		expect(board.log).toEqual([
			[10, 'down'],
			[40, 'up'],
		]);
	});

	it('starts its log with the press where the button was held through the order', () => {
		const held = createBoard('infla', 7, 1, 10);
		held.start(true);
		expect(held.log).toEqual([[0, 'down']]);
		const not = createBoard('infla', 7, 1, 10);
		not.start(false);
		expect(not.log).toEqual([]);
	});

	it('puts an input the simulation already stepped past at its next step, never back in time', () => {
		const board = createBoard('cuerda', 7, 1, 10);
		board.start(false);
		board.advanceTo(20);
		board.input('down', 18);
		board.input('up', 12);
		expect(board.log).toEqual([
			[20, 'down'],
			[20, 'up'],
		]);
	});

	it('logs nothing past the play’s end, nor once it’s decided', () => {
		const board = createBoard('infla', 7, 1, 10);
		board.start(false);
		board.input('down', board.ticks);
		expect(board.log).toEqual([]);
		// Let go at once, the balloon goes flat: decided long before its time is up.
		board.input('down', 5);
		board.input('up', 8);
		board.advanceTo(20);
		expect(board.tick).toBe(9);
		expect(board.over).toBe(true);
		board.input('down', 12);
		expect(board.log).toEqual([
			[5, 'down'],
			[8, 'up'],
		]);
	});

	it('logs at most the room’s cap of inputs: mashing never helps', () => {
		const board = createBoard('cuerda', 7, 2, 10);
		board.start(false);
		for (let tick = 0; tick < 200; tick += 1) board.input(tick % 2 === 0 ? 'down' : 'up', tick);
		expect(board.log).toHaveLength(MAX_EVENTS);
	});

	it('is over once its time is up, even with nothing done', () => {
		const board = createBoard('infla', 7, 1, 10);
		board.start(false);
		board.advanceTo(board.ticks - 1);
		expect(board.over).toBe(false);
		board.advanceTo(board.ticks + 50);
		expect(board.tick).toBe(board.ticks);
		expect(board.over).toBe(true);
		expect(board.outcome()).toEqual({ passed: false, precision: 0, extra: 0 });
	});

	it('plays on past its goal until its time is up: the goal met isn’t its end', () => {
		const board = createBoard('infla', 7, 1, 10);
		board.start(false);
		board.input('down', 0);
		while (board.state.size < (board.state.targets[0] ?? 0)) board.advanceTo(board.tick + 1);
		board.input('up', board.tick);
		board.advanceTo(board.tick + 1);
		expect(MICROGAME.infla.tally(board.state)).toEqual({ goal: 1, cleared: 1 });
		expect(board.outcome()).toMatchObject({ passed: true, extra: 0 });
		expect(board.over).toBe(false);
		// Past the goal, presses still go into the log. Held on, the next balloon pops: that ends the
		// run, and the microgame stays passed.
		board.input('down', board.tick);
		expect(board.log).toHaveLength(3);
		board.finish();
		expect(board.over).toBe(true);
		expect(board.tick).toBeLessThan(board.ticks);
		expect(board.outcome()).toMatchObject({ passed: true, extra: 0 });
	});

	it('keeps the step before its last, which a frame draws between', () => {
		const board = createBoard('carril', 7, 1, 10);
		board.start(false);
		board.advanceTo(3);
		expect(board.before).not.toBe(board.state);
		expect(board.state.tick).toBe(3);
		expect(board.before.tick).toBe(2);
	});

	it('gives the room’s verdict on every vector, played live input by input', () => {
		const vectorsWithInputs = vectors.vectors.filter(
			({ log }) => Array.isArray(log) && log.length > 0,
		);
		expect(vectorsWithInputs.length).toBeGreaterThan(500);
		for (const vector of vectorsWithInputs) {
			const id = vector.microgame as MicrogameId;
			const level = vector.level as Level;
			const log = parseLog(vector.log, MICROGAME[id].ticks(level, vector.speed)) ?? [];
			const board = createBoard(id, vector.seed, level, vector.speed);
			board.start(false);
			// Each input comes as the frame before its step was drawn: the simulation is at its step.
			for (const [tick, kind] of log) {
				board.advanceTo(tick);
				board.input(kind, tick);
			}
			board.finish();
			const played = run(id, vector.seed, level, vector.speed, board.log);
			expect(board.log, `${id} ${vector.seed}`).toEqual(log.slice(0, board.log.length));
			expect(board.outcome().passed).toBe(vector.passed);
			expect(board.outcome().extra).toBe(vector.extra);
			expect(played.passed).toBe(vector.passed);
			expect(hashOf(MICROGAME[id].fields(board.state as never))).toBe(played.hash);
		}
	});
});
