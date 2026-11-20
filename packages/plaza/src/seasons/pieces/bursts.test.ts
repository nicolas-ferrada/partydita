import { describe, expect, it } from 'vitest';
import { STAGE } from '../../layout';
import {
	DIRECTIONS,
	FADE,
	RISE,
	risingAt,
	SHELLS,
	shellAt,
	SPARKS,
	sparkAt,
	sparkLight,
} from './bursts';

describe('shellAt', () => {
	it('is the same shell at the same time, on every frame', () => {
		expect(shellAt(2, 41.3, 6)).toEqual(shellAt(2, 41.3, 6));
	});

	it('bursts behind the stage and the houses beside it, over their roofs, and goes up from there', () => {
		for (let i = 0; i < SHELLS; i++) {
			for (let time = 0; time < 60; time += 0.7) {
				const { from, burst, color } = shellAt(i, time, 6);
				expect(burst.x).toBeGreaterThan(STAGE.x0 - 4);
				expect(burst.x).toBeLessThan(STAGE.x1 + 1);
				// Over the roofs, and under the top of the plaza view.
				expect(burst.y).toBeGreaterThan(3.5);
				expect(burst.y).toBeLessThan(5.5);
				// Behind the back row of houses, in front of the skyline.
				expect(burst.z).toBeLessThan(-10);
				expect(burst.z).toBeGreaterThan(-12.5);
				expect(from.y).toBe(STAGE.h);
				expect(color).toBeGreaterThanOrEqual(0);
				expect(color).toBeLessThan(6);
			}
		}
	});

	it('goes up again elsewhere on its next round', () => {
		const first = shellAt(0, 0.2, 6);
		const later = [1, 2, 3].map((n) => shellAt(0, 0.2 + n * 3.6, 6).burst);
		expect(later.some((burst) => burst.x !== first.burst.x)).toBe(true);
		expect(shellAt(0, 0.2 + 3.6, 6).age).toBeCloseTo(first.age);
	});

	it('keeps the shells off each other’s beat', () => {
		const ages = Array.from({ length: SHELLS }, (_, i) => shellAt(i, 10, 6).age);
		expect(new Set(ages.map((age) => age.toFixed(3))).size).toBe(SHELLS);
	});
});

describe('a shell’s flight', () => {
	const shell = shellAt(1, 0, 6);

	it('rises from where it went up to where it bursts', () => {
		expect(risingAt(shell, 0)).toEqual(shell.from);
		const top = risingAt(shell, 1);
		expect(top.x).toBeCloseTo(shell.burst.x);
		expect(top.y).toBeCloseTo(shell.burst.y);
		expect(risingAt(shell, 0.5).y).toBeGreaterThan((shell.from.y + shell.burst.y) / 2);
	});

	it('bursts into sparks that fly out from where it burst, slow down and fall', () => {
		expect(DIRECTIONS).toHaveLength(SPARKS);
		for (const d of DIRECTIONS) expect(Math.hypot(d.x, d.y, d.z)).toBeCloseTo(1);
		const up = DIRECTIONS[0] ?? { x: 0, y: 1, z: 0 };
		expect(sparkAt(shell.burst, up, 0)).toEqual(shell.burst);
		const early = sparkAt(shell.burst, up, 0.3).y - shell.burst.y;
		const later = sparkAt(shell.burst, up, 0.6).y - sparkAt(shell.burst, up, 0.3).y;
		expect(early).toBeGreaterThan(later);
		const sideways = { x: 1, y: 0, z: 0 };
		expect(sparkAt(shell.burst, sideways, 1.5).y).toBeLessThan(shell.burst.y);
	});

	it('fades its sparks out', () => {
		expect(sparkLight(0)).toBe(1);
		expect(sparkLight(FADE / 2)).toBeLessThan(0.5);
		expect(sparkLight(FADE)).toBe(0);
		expect(sparkLight(-0.1)).toBe(0);
		expect(RISE).toBeGreaterThan(0);
	});
});
