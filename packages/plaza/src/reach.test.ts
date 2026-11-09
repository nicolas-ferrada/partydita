import { describe, expect, it } from 'vitest';
import { PLAYER_START } from './avatars/avatars';
import { onArm, onTable, TABLE } from './layout';
import { distanceTo, REACH, tableNear } from './reach';
import { TABLES, tableOf, type TableId } from './tables';

describe('distanceTo', () => {
	it("is the distance to a circle's edge, and 0 within it", () => {
		const circle = { kind: 'circle', x: 0, z: 0, r: 1 } as const;
		expect(distanceTo(circle, 3, 0)).toBeCloseTo(2);
		expect(distanceTo(circle, 0.5, 0)).toBe(0);
	});

	it("is the distance to a rectangle's side or corner, and 0 within it", () => {
		const rect = { kind: 'rect', x: 0, z: 0, hx: 2, hz: 1 } as const;
		expect(distanceTo(rect, 0, 3)).toBeCloseTo(2);
		expect(distanceTo(rect, 5, 5)).toBeCloseTo(5);
		expect(distanceTo(rect, 1, 0.5)).toBe(0);
	});

	it("is the distance to a curved band's sides or round ends, and 0 within it", () => {
		const curve = { kind: 'arc', x: 0, z: 0, r: 4, half: 0.5, middle: 90, sweep: 45 } as const;
		expect(distanceTo(curve, 0, 4)).toBe(0);
		expect(distanceTo(curve, 0, 6)).toBeCloseTo(1.5);
		expect(distanceTo(curve, 0, 1)).toBeCloseTo(2.5);
		// Past an end, from the end of its middle line.
		const end = { x: 4 * Math.cos(Math.PI / 4), z: 4 * Math.sin(Math.PI / 4) };
		expect(distanceTo(curve, end.x + 2, end.z - 2)).toBeCloseTo(Math.hypot(2, 2) - 0.5);
		expect(distanceTo(curve, -end.x - 2, end.z - 2)).toBeCloseTo(Math.hypot(2, 2) - 0.5);
	});

	it("is the distance to a union's nearest part, and 0 within any", () => {
		const union = {
			kind: 'union',
			parts: [
				{ kind: 'circle', x: 0, z: 0, r: 1 },
				{ kind: 'rect', x: 5, z: 0, hx: 1, hz: 1 },
			],
		} as const;
		expect(distanceTo(union, 2, 0)).toBeCloseTo(1);
		expect(distanceTo(union, 3.5, 0)).toBeCloseTo(0.5);
		expect(distanceTo(union, 5, 3)).toBeCloseTo(2);
		expect(distanceTo(union, 0.5, 0)).toBe(0);
		expect(distanceTo(union, 5.5, 0.5)).toBe(0);
	});
});

describe('tableNear', () => {
	it('is the table within reach of its edge: behind its curve, within it, and round its arms', () => {
		for (const [round, out] of [
			[0, 1],
			[20, 1],
			[60, 1],
			[0, -1],
		] as const) {
			const near = onTable({ round, out: out * (TABLE.half + REACH - 0.1) });
			const far = onTable({ round, out: out * (TABLE.half + REACH + 0.1) });
			expect(tableNear(TABLES, near.x, near.z), `${round}°, ${out}`).toBe('games');
			expect(tableNear(TABLES, far.x, far.z), `${round}°, ${out}`).toBeNull();
		}
		for (const side of [-1, 1] as const) {
			// Beside an arm, outside the horseshoe.
			const arm = onArm(side, TABLE.arm / 2);
			const beside = (d: number) => tableNear(TABLES, arm.x + side * d, arm.z);
			expect(beside(TABLE.half + REACH - 0.1), `${side}`).toBe('games');
			expect(beside(TABLE.half + REACH + 0.1), `${side}`).toBeNull();
			// Past an arm's end, toward the plaza's front.
			const past = (d: number) => tableNear(TABLES, arm.x, onArm(side, TABLE.arm + d).z);
			expect(past(REACH - 0.1), `${side}`).toBe('games');
			expect(past(REACH + 0.1), `${side}`).toBeNull();
		}
	});

	it('is none where the player starts', () => {
		expect(tableNear(TABLES, PLAYER_START.x, PLAYER_START.z)).toBeNull();
	});

	it('is the nearest of two tables within reach', () => {
		const tables = [
			{ ...tableOf('games'), footprint: { kind: 'circle', x: 0, z: 0, r: 1 } as const },
			{
				...tableOf('games'),
				id: 'another' as TableId,
				footprint: { kind: 'circle', x: 3, z: 0, r: 1 } as const,
			},
		];
		expect(tableNear(tables, 1.4, 0)).toBe('games');
		expect(tableNear(tables, 1.6, 0)).toBe('another');
	});
});
