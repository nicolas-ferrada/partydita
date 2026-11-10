// What someone in the audience voted, as their screen keeps it: the last they sent on the dilemma,
// at once, and the one before where the room refused it, unless they voted again since.
import { describe, expect, it } from 'vitest';
import { voteAnswered, votedOn, type Vote } from './vote';

describe('votedOn', () => {
	it('gives the side kept on the dilemma asked, and none on another or before any', () => {
		expect(votedOn({ index: 3, choice: 1 }, 3)).toBe(1);
		expect(votedOn({ index: 3, choice: 0 }, 3)).toBe(0);
		expect(votedOn({ index: 3, choice: 1 }, 4)).toBeNull();
		expect(votedOn(null, 3)).toBeNull();
	});
});

describe('voteAnswered', () => {
	const first: Vote = { index: 3, choice: 0 };
	const second: Vote = { index: 3, choice: 1 };

	it('keeps a vote the room took, or didn’t answer, since “Try again” sends the same', () => {
		expect(voteAnswered(second, second, first, false)).toBe(second);
	});

	it('puts back the vote before one the room refused', () => {
		expect(voteAnswered(second, second, first, true)).toBe(first);
		expect(voteAnswered(first, first, null, true)).toBeNull();
	});

	it('keeps a newer vote where an older one is refused', () => {
		const third: Vote = { index: 3, choice: 0 };
		expect(voteAnswered(third, second, first, true)).toBe(third);
	});

	it('never puts back another dilemma’s vote as this one’s', () => {
		const kept = voteAnswered(second, second, { index: 2, choice: 1 }, true);
		expect(votedOn(kept, 3)).toBeNull();
	});
});
