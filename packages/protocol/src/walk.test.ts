import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { buildWalk, timedWalk, walk, type Walk } from './walk';

const ACTIVITIES = ['to', 'dir', 'sit'] as const;

/** How many of `to`, `dir` and `sit` a walk has. */
const activities = (built: Walk) => ACTIVITIES.filter((field) => field in built).length;

describe('buildWalk', () => {
	it('builds each kind of walk: standing, walking there, steered and sitting', () => {
		expect(buildWalk({ pos: [1, -2] })).toEqual({ pos: [1, -2] });
		expect(buildWalk({ pos: [1, -2], to: [3, 4] })).toEqual({ pos: [1, -2], to: [3, 4] });
		expect(buildWalk({ pos: [1, -2], dir: 90 })).toEqual({ pos: [1, -2], dir: 90 });
		const sit = { table: 'impostor', seat: 3 };
		expect(buildWalk({ pos: [1, -2], sit })).toEqual({ pos: [1, -2], sit });
	});

	it('never builds two of to, dir and sit at once', () => {
		const sit = { table: 'quiz', seat: 0 };
		const mixed = [
			{ pos: [0, 0], to: [1, 1], dir: 90 },
			{ pos: [0, 0], to: [1, 1], sit },
			{ pos: [0, 0], dir: 90, sit },
			{ pos: [0, 0], to: [1, 1], dir: 90, sit },
		];
		for (const sent of mixed) expect(buildWalk(sent as unknown as Walk)).toBeNull();
		const single: Walk[] = [
			{ pos: [0, 0] },
			{ pos: [0, 0], to: [1, 1] },
			{ pos: [0, 0], dir: 45 },
			{ pos: [0, 0], sit },
		];
		for (const sent of single) expect(activities(buildWalk(sent) as Walk)).toBeLessThanOrEqual(1);
	});

	it('turns a heading into a whole degree from 0 to 359', () => {
		const heading = (dir: number) => {
			const built = buildWalk({ pos: [0, 0], dir });
			return built !== null && 'dir' in built ? built.dir : undefined;
		};
		expect(heading(0)).toBe(0);
		expect(heading(89.4)).toBe(89);
		expect(heading(89.5)).toBe(90);
		expect(heading(359.4)).toBe(359);
		expect(heading(359.6)).toBe(0);
		expect(heading(360)).toBe(0);
		expect(heading(725)).toBe(5);
		expect(heading(-90)).toBe(270);
		expect(heading(-0.4)).toBe(0);
		expect(Object.is(heading(-0.4), 0)).toBe(true);
		for (let dir = -720; dir <= 720; dir += 7.3) {
			const whole = heading(dir) as number;
			expect(Number.isInteger(whole) && whole >= 0 && whole < 360).toBe(true);
		}
	});

	it('rounds each place to the centimetre', () => {
		expect(buildWalk({ pos: [1.23456, -7.891], to: [0.004, 2.006] })).toEqual({
			pos: [1.23, -7.89],
			to: [0, 2.01],
		});
		const built = buildWalk({ pos: [-0.001, 0.001] });
		expect(built?.pos.every((axis) => Object.is(axis, 0))).toBe(true);
	});

	it('builds none the room would drop', () => {
		const dropped: Walk[] = [
			{ pos: [Number.NaN, 0] },
			{ pos: [0, Number.POSITIVE_INFINITY] },
			{ pos: [1000.01, 0] },
			{ pos: [0, -1001] },
			{ pos: [0, 0], to: [0, 2000] },
			{ pos: [0, 0], to: [Number.NaN, 0] },
			{ pos: [0, 0], dir: Number.NaN },
			{ pos: [0, 0], sit: { table: '', seat: 0 } },
			{ pos: [0, 0], sit: { table: 'a'.repeat(25), seat: 0 } },
			{ pos: [0, 0], sit: { table: 'mesa-1', seat: 0 } },
			{ pos: [0, 0], sit: { table: 'quiz', seat: -1 } },
			{ pos: [0, 0], sit: { table: 'quiz', seat: 32 } },
			{ pos: [0, 0], sit: { table: 'quiz', seat: 1.5 } },
		];
		for (const sent of dropped) expect(buildWalk(sent)).toBeNull();
		expect(buildWalk({ pos: [-1000, 1000], to: [1000.004, 0] })).toEqual({
			pos: [-1000, 1000],
			to: [1000, 0],
		});
		const edge = { table: `T_${'a'.repeat(22)}`, seat: 31 };
		expect(buildWalk({ pos: [0, 0], sit: edge })).toEqual({ pos: [0, 0], sit: edge });
	});

	it('leaves out any other field', () => {
		const sent = { pos: [0, 0], to: [1, 1], speed: 3 } as unknown as Walk;
		expect(buildWalk(sent)).toEqual({ pos: [0, 0], to: [1, 1] });
		const sit = { table: 'quiz', seat: 2, cushion: true } as unknown as {
			table: string;
			seat: number;
		};
		expect(buildWalk({ pos: [0, 0], sit })).toEqual({
			pos: [0, 0],
			sit: { table: 'quiz', seat: 2 },
		});
	});
});

describe('walk', () => {
	const read = (value: unknown) => walk(value, 'walk');

	it('reads each kind of walk', () => {
		const walks = [
			{ pos: [1.5, -2] },
			{ pos: [1.5, -2], to: [3, 4] },
			{ pos: [1.5, -2], dir: 270 },
			{ pos: [1.5, -2], sit: { table: 'quiz', seat: 0 } },
		];
		for (const value of walks) expect(read(value)).toEqual(value);
	});

	it('counts a null field as left out, and leaves out fields it doesn’t know', () => {
		expect(read({ pos: [0, 0], to: null, dir: 90, sit: null, speed: 2 })).toEqual({
			pos: [0, 0],
			dir: 90,
		});
	});

	it('refuses an off-shape walk, or one doing two things', () => {
		const offShape = [
			undefined,
			{},
			{ pos: [0] },
			{ pos: [0, 0, 0] },
			{ pos: ['0', 0] },
			{ pos: { x: 0, z: 0 } },
			{ pos: [0, 0], to: [1] },
			{ pos: [0, 0], dir: '90' },
			{ pos: [0, 0], sit: { table: 'quiz' } },
			{ pos: [0, 0], to: [1, 1], dir: 90 },
			{ pos: [0, 0], dir: 90, sit: { table: 'quiz', seat: 0 } },
		];
		for (const value of offShape) expect(() => read(value)).toThrow(ProtocolError);
	});

	it('reads when the room got a walk', () => {
		expect(timedWalk({ pos: [0, 0], to: [1, 1], at: 1793551000000 }, 'walk')).toEqual({
			pos: [0, 0],
			to: [1, 1],
			at: 1793551000000,
		});
		expect(() => timedWalk({ pos: [0, 0] }, 'walk')).toThrow('walk.at: expected a number');
	});
});
