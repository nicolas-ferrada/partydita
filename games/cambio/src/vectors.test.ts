// The shared simulation's test vectors, run against this app's copy of it. The folder `sim/` is the
// server's own, copied byte for byte, never edited here: these vectors are what proves the two give
// the same result to the last bit. To take a new version of the rules, copy the server's folder again,
// its vectors file included, over `sim/`, and this test must pass on it whole; the view's `sim`
// names the version the room plays, and a device whose `SIM_VERSION` differs refuses to play
// (`plays.ts`).
import { describe, expect, it } from 'vitest';
import {
	hashOf,
	MICROGAME,
	MICROGAMES,
	parseLog,
	run,
	schedule,
	seedOf,
	SIM_VERSION,
	simulate,
	type Level,
	type MicrogameId,
} from './sim';
import vectors from './sim/vectors.json';

interface Vector {
	readonly microgame: string;
	readonly seed: number;
	readonly level: number;
	readonly speed: number;
	readonly log: unknown;
	readonly passed: boolean;
	readonly precision: number;
	readonly stateHash: number;
}

const ALL = vectors.vectors as readonly Vector[];

const microgameOf = (id: string): MicrogameId => {
	expect(MICROGAMES).toContain(id);
	return id as MicrogameId;
};

const levelOf = (level: number): Level => {
	expect([1, 2, 3]).toContain(level);
	return level as Level;
};

describe('the shared simulation’s copy', () => {
	it('is the version its vectors were made for', () => {
		expect(vectors.version).toBe(SIM_VERSION);
	});

	it('has vectors for every microgame it plays', () => {
		expect(new Set(ALL.map(({ microgame }) => microgame))).toEqual(new Set(MICROGAMES));
		expect(ALL.length).toBeGreaterThan(1000);
	});

	it('gives every vector’s outcome and final state, to the last bit', () => {
		const wrong: string[] = [];
		for (const [index, vector] of ALL.entries()) {
			const id = microgameOf(vector.microgame);
			const level = levelOf(vector.level);
			const game = MICROGAME[id];
			const log = parseLog(vector.log, game.ticks(level, vector.speed));
			if (log === null) {
				wrong.push(`${index}: its log doesn’t parse`);
				continue;
			}
			const result = run(id, vector.seed, level, vector.speed, log);
			if (
				result.passed !== vector.passed ||
				result.precision !== vector.precision ||
				result.hash !== vector.stateHash
			) {
				wrong.push(`${index}: ${id} gave ${JSON.stringify(result)}`);
			}
		}
		expect(wrong).toEqual([]);
	});

	it('gives the same final state stepped one step at a time, as a device plays it', () => {
		for (const vector of ALL.filter((_, index) => index % 7 === 0)) {
			const id = microgameOf(vector.microgame);
			const level = levelOf(vector.level);
			const game = MICROGAME[id];
			const log = parseLog(vector.log, game.ticks(level, vector.speed)) ?? [];
			const state = simulate(game as never, vector.seed, level, vector.speed, log);
			expect(hashOf((game as { fields(state: unknown): number[] }).fields(state))).toBe(
				vector.stateHash,
			);
		}
	});

	it('gives every microgame’s seed', () => {
		expect(vectors.seeds.length).toBeGreaterThan(0);
		for (const { seed, block, i, value } of vectors.seeds) {
			expect(seedOf(seed, block, i), `${seed} ${block} ${i}`).toBe(value);
		}
	});

	it('schedules every block', () => {
		expect(vectors.schedules.length).toBeGreaterThan(0);
		for (const { list, level, speed, slots } of vectors.schedules) {
			expect(schedule(list.map(microgameOf), levelOf(level), speed)).toEqual(slots);
		}
	});

	it('refuses every log that isn’t one', () => {
		expect(vectors.invalid.length).toBeGreaterThan(0);
		for (const { ticks, log } of vectors.invalid) expect(parseLog(log, ticks)).toBeNull();
	});
});
