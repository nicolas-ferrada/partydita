import { describe, expect, it } from 'vitest';
import { createBoard } from './board';
import { hashOf, MAX_EVENTS, MICROGAME, parseLog, run, type Level, type MicrogameId } from './sim';
import vectors from './sim/vectors.json';

describe('a board', () => {
	it('logs each tap at its step from the play’s start', () => {
		const board = createBoard('infla', 7, 1, 10);
		board.tap(10.9);
		board.tap(40);
		expect(board.log).toEqual([
			[10, 'down'],
			[40, 'down'],
		]);
	});

	it('puts a tap the simulation already stepped past at its next step, never back in time', () => {
		const board = createBoard('cuerda', 7, 1, 10);
		board.advanceTo(20);
		board.tap(18);
		board.tap(12);
		expect(board.log).toEqual([
			[20, 'down'],
			[20, 'down'],
		]);
	});

	it('logs nothing past the play’s end, nor once every moment is behind', () => {
		const board = createBoard('infla', 7, 1, 10);
		board.tap(board.ticks);
		expect(board.log).toEqual([]);
		// The bike let alone: its last obstacle is behind before its time is up.
		const road = createBoard('carril', 7, 1, 10);
		road.finish();
		expect(road.over).toBe(true);
		road.tap(road.tick);
		expect(road.log).toEqual([]);
	});

	it('logs at most the room’s cap of inputs: mashing never helps', () => {
		const board = createBoard('cuerda', 7, 2, 10);
		for (let tick = 0; tick < 200; tick += 1) board.tap(tick);
		expect(board.log).toHaveLength(MAX_EVENTS);
	});

	it('is over once its time is up, even with nothing done', () => {
		const board = createBoard('infla', 7, 1, 10);
		board.advanceTo(board.ticks - 1);
		expect(board.over).toBe(false);
		board.advanceTo(board.ticks + 50);
		expect(board.tick).toBe(board.ticks);
		expect(board.over).toBe(true);
		expect(board.outcome()).toEqual({ passed: false, precision: 0, extra: 0 });
	});

	it('plays on past its goal and past a miss until its time is up: neither is its end', () => {
		/** Stops Infla's balloon as it reaches its outline. */
		const stop = (board: ReturnType<typeof createBoard<'infla'>>): void => {
			const { n } = board.state;
			while (board.state.size < (board.state.targets[n] ?? 0)) board.advanceTo(board.tick + 1);
			board.tap(board.tick);
			board.advanceTo(board.tick + 1);
		};
		const board = createBoard('infla', 7, 1, 10);
		stop(board);
		stop(board);
		expect(MICROGAME.infla.tally(board.state)).toEqual({ goal: 2, cleared: 2 });
		expect(board.outcome()).toMatchObject({ passed: true, extra: 0 });
		expect(board.over).toBe(false);
		// Past the goal, taps still go into the log. Let alone, the next balloon pops, and the
		// microgame stays passed, to its last step.
		stop(board);
		expect(board.log).toHaveLength(3);
		board.finish();
		expect(board.tick).toBe(board.ticks);
		expect(board.outcome()).toMatchObject({ passed: true, extra: 1 });
		// A miss before the goal fails it, and it plays on the same way, for its points.
		const missed = createBoard('infla', 7, 1, 10);
		missed.tap(25);
		missed.advanceTo(26);
		expect(missed.state.missed).toBe(true);
		expect(missed.over).toBe(false);
		stop(missed);
		stop(missed);
		stop(missed);
		expect(missed.outcome()).toEqual({ passed: false, precision: 0, extra: 1 });
	});

	it('keeps the step before its last, which a frame draws between', () => {
		const board = createBoard('carril', 7, 1, 10);
		board.advanceTo(3);
		expect(board.before).not.toBe(board.state);
		expect(board.state.tick).toBe(3);
		expect(board.before.tick).toBe(2);
	});

	it('gives the room’s verdict on every vector of taps, played live tap by tap', () => {
		const taps = vectors.vectors.filter(
			({ log }) => Array.isArray(log) && log.length > 0 && log.every(([, kind]) => kind === 'down'),
		);
		expect(taps.length).toBeGreaterThan(500);
		for (const vector of taps) {
			const id = vector.microgame as MicrogameId;
			const level = vector.level as Level;
			const log = parseLog(vector.log, MICROGAME[id].ticks(level, vector.speed)) ?? [];
			const board = createBoard(id, vector.seed, level, vector.speed);
			// Each tap comes as the frame before its step was drawn: the simulation is at its step.
			for (const [tick] of log) {
				board.advanceTo(tick);
				board.tap(tick);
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
