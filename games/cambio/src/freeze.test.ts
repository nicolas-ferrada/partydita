import { describe, expect, it } from 'vitest';
import { FREEZE_MS, freezeMsOf, frozenAt } from './freeze';
import { msOf, PAYOFF_TICKS, scale } from './sim';

describe('the change’s freeze', () => {
	it('holds the stage from the change for an instant, within the payoff at every speed', () => {
		for (let speed = 10; speed <= 20; speed += 1) {
			const payoff = msOf(scale(PAYOFF_TICKS, speed));
			const freeze = freezeMsOf(payoff);
			expect(freeze).toBeGreaterThan(0);
			expect(freeze).toBeLessThanOrEqual(FREEZE_MS);
			expect(freeze).toBeLessThanOrEqual(payoff / 2);
		}
		// 0.15 s of ×1.0's 0.4 s payoff, and half of ×2.0's 0.2 s.
		expect(freezeMsOf(400)).toBe(150);
		expect(freezeMsOf(200)).toBe(100);
	});

	it('is frozen only from the change until its instant is over', () => {
		expect(frozenAt(1000, 400, 999)).toBe(false);
		expect(frozenAt(1000, 400, 1000)).toBe(true);
		expect(frozenAt(1000, 400, 1149)).toBe(true);
		expect(frozenAt(1000, 400, 1150)).toBe(false);
	});
});
