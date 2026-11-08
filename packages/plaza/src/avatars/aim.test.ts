import { describe, expect, it } from 'vitest';
import { facing, wrapAngle } from '../blend';
import { aimAt } from './aim';

/** Which way the arm points, on the ground: the body's facing, and the arm's way from it. */
const pointsAt = (aim: ReturnType<typeof aimAt>): number =>
	aim.facing + (aim.arm === 1 ? 1 : -1) * (Math.PI / 2 - aim.reach);

/** Someone `angle` radians off the way an avatar at `from` faces, `base`. */
const off = (from: { x: number; z: number }, base: number, angle: number) => ({
	x: from.x + Math.sin(base + angle) * 1.5,
	z: from.z + Math.cos(base + angle) * 1.5,
});

describe('aimAt', () => {
	it('points straight ahead at someone ahead, without turning', () => {
		const aim = aimAt({ x: 0, z: 0 }, 0, { x: 0, z: 2 });
		expect(aim.facing).toBeCloseTo(0);
		expect(aim.reach).toBeCloseTo(Math.PI / 2);
	});

	it('turns part of the way, and the arm on their side points the rest of it', () => {
		const from = { x: 1, z: -2 };
		for (const base of [0, 1, -2.5, Math.PI]) {
			// As far to the side as the neighbours at a table.
			for (const angle of [-1.4, -0.6, -0.1, 0.1, 0.6, 1.4]) {
				const to = off(from, base, angle);
				const aim = aimAt(from, base, to);
				expect(Math.abs(wrapAngle(aim.facing - base))).toBeLessThanOrEqual(0.5 + 1e-9);
				expect(Math.abs(wrapAngle(aim.facing - base))).toBeLessThan(Math.abs(angle));
				expect(aim.arm).toBe(angle > 0 ? 1 : 0);
				expect(wrapAngle(pointsAt(aim) - facing(from.x, from.z, to.x, to.z))).toBeCloseTo(0, 9);
			}
		}
	});

	it('points ahead of someone further to the side, never back through the body', () => {
		const from = { x: 0, z: 0 };
		for (const angle of [2.2, -2.2, 3]) {
			const aim = aimAt(from, 0, off(from, 0, angle));
			expect(aim.arm).toBe(angle > 0 ? 1 : 0);
			expect(aim.reach).toBeGreaterThan(0.5);
			// Between where the body faces and where they are.
			expect(Math.sign(pointsAt(aim))).toBe(Math.sign(angle));
			expect(Math.abs(pointsAt(aim))).toBeLessThan(Math.abs(angle));
		}
	});
});
