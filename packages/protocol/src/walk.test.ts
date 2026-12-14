import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { buildWalk, centimetres, timedWalk, walk, type Walk } from './walk';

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

	it('turns the way one who stands faces into a whole degree from 0 to 359, as a heading', () => {
		const facing = (face: number) => {
			const built = buildWalk({ pos: [0, 0], face });
			return built !== null && 'face' in built ? built.face : undefined;
		};
		expect(buildWalk({ pos: [1, -2], face: 90 })).toEqual({ pos: [1, -2], face: 90 });
		expect(facing(89.5)).toBe(90);
		expect(facing(359.6)).toBe(0);
		expect(facing(-90)).toBe(270);
		expect(Object.is(facing(-0.4), 0)).toBe(true);
		for (let face = -720; face <= 720; face += 7.3) {
			const whole = facing(face) as number;
			expect(Number.isInteger(whole) && whole >= 0 && whole < 360).toBe(true);
		}
	});

	it('says which way they face only on a walk that stands', () => {
		const sit = { table: 'quiz', seat: 0 };
		const others = [
			{ pos: [0, 0], to: [1, 1], face: 90 },
			{ pos: [0, 0], dir: 45, face: 90 },
			{ pos: [0, 0], sit, face: 90 },
		] as unknown as Walk[];
		for (const sent of others) expect(buildWalk(sent)).not.toHaveProperty('face');
		expect(buildWalk({ pos: [0, 0], to: [1, 1], face: Number.NaN } as unknown as Walk)).toEqual({
			pos: [0, 0],
			to: [1, 1],
		});
	});

	it('rounds each place to the centimetre', () => {
		expect(buildWalk({ pos: [1.23456, -7.891], to: [0.004, 2.006] })).toEqual({
			pos: [1.23, -7.89],
			to: [0, 2.01],
		});
		const built = buildWalk({ pos: [-0.001, 0.001] });
		expect(built?.pos.every((axis) => Object.is(axis, 0))).toBe(true);
	});

	it('rounds a place as the walk built from it does', () => {
		for (const metres of [1.23456, -7.891, 0.575, -0.004, 3.2]) {
			expect(buildWalk({ pos: [metres, metres] })?.pos).toEqual([
				centimetres(metres),
				centimetres(metres),
			]);
		}
		expect(Object.is(centimetres(-0.004), 0)).toBe(true);
		expect(centimetres(centimetres(0.575))).toBe(centimetres(0.575));
	});

	it('builds none that is no walk at all', () => {
		const dropped: Walk[] = [
			{ pos: [Number.NaN, 0] },
			{ pos: [0, Number.POSITIVE_INFINITY] },
			{ pos: [0, 0], to: [Number.NaN, 0] },
			{ pos: [0, 0], dir: Number.NaN },
			{ pos: [0, 0], face: Number.NaN },
			{ pos: [0, 0], face: Number.NEGATIVE_INFINITY },
			{ pos: [0, 0], sit: { table: '', seat: 0 } },
			{ pos: [0, 0], sit: { table: 'quiz', seat: -1 } },
			{ pos: [0, 0], sit: { table: 'quiz', seat: 1.5 } },
		];
		for (const sent of dropped) expect(buildWalk(sent)).toBeNull();
	});

	it('leaves how far a place, a table or a seat may go to the room', () => {
		expect(buildWalk({ pos: [-5000, 5000], to: [12_000.004, 0] })).toEqual({
			pos: [-5000, 5000],
			to: [12_000, 0],
		});
		const far = { table: 'a-long-table-id-with-dashes-1', seat: 100 };
		expect(buildWalk({ pos: [0, 0], sit: far })).toEqual({ pos: [0, 0], sit: far });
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
			{ pos: [1.5, -2], face: 0 },
			{ pos: [1.5, -2], face: 359 },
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
		expect(read({ pos: [0, 0], face: null })).toEqual({ pos: [0, 0] });
	});

	it('reads which way they face only on a walk that stands, unread with anything else', () => {
		expect(read({ pos: [0, 0], to: [1, 1], face: 90 })).toEqual({ pos: [0, 0], to: [1, 1] });
		expect(read({ pos: [0, 0], dir: 45, face: 'north' })).toEqual({ pos: [0, 0], dir: 45 });
		const sit = { table: 'quiz', seat: 0 };
		expect(read({ pos: [0, 0], sit, face: 400 })).toEqual({ pos: [0, 0], sit });
	});

	it('refuses a walk that stands facing a way that isn’t one', () => {
		for (const face of ['90', -1, -0.5, 360, 360.5, 720, true, [90], { deg: 90 }])
			expect(() => read({ pos: [0, 0], face }), String(face)).toThrow(ProtocolError);
		expect(() => read({ pos: [0, 0], face: 360 })).toThrow('walk.face');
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
		expect(timedWalk({ pos: [0, 0], face: 180, at: 1793551000000 }, 'walk')).toEqual({
			pos: [0, 0],
			face: 180,
			at: 1793551000000,
		});
	});
});
