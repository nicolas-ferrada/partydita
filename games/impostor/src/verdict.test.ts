import { describe, expect, it } from 'vitest';
import { sawResultCome, SUSPENSE_MS, verdictAt, type Seen } from './verdict';

const seen = (phase: string | null, extra: Partial<Seen> = {}): Seen => ({
	phase,
	round: 2,
	runoff: false,
	live: true,
	...extra,
});

describe('verdictAt', () => {
	it('shows the verdict the suspense after the screen saw the result come, on the server’s clock', () => {
		expect(verdictAt({ seenAt: 10_000, deadline: 16_000, timeScale: 1 })).toBe(
			10_000 + SUSPENSE_MS,
		);
	});

	it('waits longer with longer timers, as the phase does', () => {
		expect(verdictAt({ seenAt: 10_000, deadline: 30_000, timeScale: 2 })).toBe(
			10_000 + 2 * SUSPENSE_MS,
		);
		expect(verdictAt({ seenAt: 10_000, deadline: 30_000, timeScale: 1.5 })).toBe(
			10_000 + 1.5 * SUSPENSE_MS,
		);
	});

	it('never shows it after the phase ends', () => {
		expect(verdictAt({ seenAt: 10_000, deadline: 10_500, timeScale: 1 })).toBe(10_500);
		expect(verdictAt({ seenAt: 10_000, deadline: null, timeScale: 1 })).toBe(10_000 + SUSPENSE_MS);
	});

	it('shows it at once where the screen didn’t see the result come, or knows no clock yet', () => {
		expect(verdictAt({ seenAt: null, deadline: 16_000, timeScale: 1 })).toBeNull();
	});

	it('shows it at about the same moment on screens that saw the result a moment apart', () => {
		const first = verdictAt({ seenAt: 10_000, deadline: 16_000, timeScale: 1 }) ?? 0;
		const later = verdictAt({ seenAt: 10_080, deadline: 16_000, timeScale: 1 }) ?? 0;
		expect(later - first).toBe(80);
	});
});

describe('sawResultCome', () => {
	it('is so for a screen that saw the vote, or anything else, before the result, all live', () => {
		expect(sawResultCome(seen('vote'), seen('vote_result'))).toBe(true);
		expect(sawResultCome(seen('vote', { runoff: true }), seen('vote_result'))).toBe(true);
	});

	it('isn’t so for a first screen, nor one back from reconnecting', () => {
		expect(sawResultCome(null, seen('vote_result'))).toBe(false);
		expect(sawResultCome(seen('vote', { live: false }), seen('vote_result'))).toBe(false);
		expect(sawResultCome(seen('vote'), seen('vote_result', { live: false }))).toBe(false);
	});

	it('isn’t so for the same result again, nor another phase', () => {
		expect(sawResultCome(seen('vote_result'), seen('vote_result'))).toBe(false);
		expect(sawResultCome(seen('vote'), seen('impostor_guess'))).toBe(false);
	});
});
