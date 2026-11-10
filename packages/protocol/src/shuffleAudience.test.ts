import { describe, expect, it } from 'vitest';
import { shuffleRoundVoteKey } from './shuffleAudience';

const SPIN = 1767225600000;
const round = { stage: 3, spinAt: SPIN };

describe('shuffleRoundVoteKey', () => {
	it('gives the round game’s own key, everything after the first colon', () => {
		expect(shuffleRoundVoteKey(`3@${SPIN}:1:0`, round)).toBe('1:0');
		expect(shuffleRoundVoteKey(`3@${SPIN}:q7`, round)).toBe('q7');
	});

	it('gives nothing for another round’s key', () => {
		expect(shuffleRoundVoteKey(`2@${SPIN}:1:0`, round)).toBeNull();
		expect(shuffleRoundVoteKey(`3@${SPIN}:1:0`, { stage: 4, spinAt: SPIN })).toBeNull();
	});

	it('gives nothing for the same round’s key from before the host skipped its game', () => {
		expect(shuffleRoundVoteKey(`3@${SPIN}:1:0`, { stage: 3, spinAt: SPIN + 2500 })).toBeNull();
	});

	it('gives nothing for a key off the Zapping’s shape', () => {
		for (const key of ['', '1:0', '3', `3@${SPIN}`, `@${SPIN}:1`, `03@${SPIN}:1`, `3@${SPIN}x:1`]) {
			expect(shuffleRoundVoteKey(key, round), key).toBeNull();
		}
	});
});
