import { describe, expect, it } from 'vitest';
import { onPlank, PLANK, plankGround, planksOf, type Plank } from './benches';

const seat = (x: number, z: number, facing = 0) => ({ x, z, facing, height: 0.42 });

describe('planksOf', () => {
	it('lays a plank under each seat, as high as it and across the way it faces', () => {
		const row = [seat(0, 0, 0.3), seat(0.9, 0.2, -0.4)];
		expect(planksOf(row)).toMatchObject(
			row.map(({ x, z, facing, height }) => ({ x, z, facing, height })),
		);
	});

	it('makes each as wide as the room to its nearest neighbour, short of the widest', () => {
		const [near, nearer, alone] = planksOf([seat(0, 0), seat(0.8, 0), seat(3, 0)]);
		expect(near?.width).toBeCloseTo(0.8 - PLANK.gap);
		expect(nearer?.width).toBeCloseTo(0.8 - PLANK.gap);
		expect(alone?.width).toBeCloseTo(PLANK.widest);
	});
});

describe('onPlank', () => {
	it('tells the ground under a plank, turned whichever way its seat faces', () => {
		// Facing +x, so lying along z.
		const plank: Plank = { x: 1, z: 2, facing: Math.PI / 2, height: 0.42, width: 1 };
		expect(onPlank(plank, 1, 2.45)).toBe(true);
		expect(onPlank(plank, 1.15, 2)).toBe(true);
		expect(onPlank(plank, 1, 2.55)).toBe(false);
		expect(onPlank(plank, 1.45, 2)).toBe(false);
	});
});

describe('plankGround', () => {
	it('takes in the whole plank, and little around it', () => {
		for (const facing of [0, 0.7, Math.PI / 2, 2.5])
			for (const width of [0.4, 0.75, PLANK.widest]) {
				const plank: Plank = { x: -1, z: 0.5, facing, height: 0.42, width };
				const ground = plankGround(plank);
				for (const o of ground) {
					expect(o.kind).toBe('circle');
					if (o.kind === 'circle') expect(o.r).toBeLessThanOrEqual(Math.SQRT1_2 * PLANK.depth);
				}
				const covered = (x: number, z: number) =>
					ground.some((o) => o.kind === 'circle' && Math.hypot(x - o.x, z - o.z) <= o.r);
				for (let x = plank.x - 0.6; x <= plank.x + 0.6; x += 0.01)
					for (let z = plank.z - 0.6; z <= plank.z + 0.6; z += 0.01)
						if (onPlank(plank, x, z)) expect(covered(x, z), `${facing}, ${width}`).toBe(true);
			}
	});
});
