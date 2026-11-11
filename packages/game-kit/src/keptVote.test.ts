import { afterEach, describe, expect, it, vi } from 'vitest';
import { keptVote } from './keptVote';
import { FORGETFUL, type GameMemory } from './memory';

/** A memory that keeps what it's given, as a device's storage. */
function memoryOf(): GameMemory & { readonly held: Map<string, string> } {
	const held = new Map<string, string>();
	return { held, get: (key) => held.get(key), set: (key, value) => void held.set(key, value) };
}

/** The fourth question of a Trivia game, as its screen keys it: its index and when it opened. */
const QUESTION = { game: 'quiz', key: '3@1762520004200' };

/** Whether the memory holds a vote: the device forgot it when it holds nothing, or nothing more. */
const holds = (memory: ReturnType<typeof memoryOf>): boolean =>
	[...memory.held.values()].some((value) => value !== '');

describe('the audience’s kept vote', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('brings back the vote kept on a question, as after a reload', () => {
		const memory = memoryOf();
		keptVote(memory).keep(QUESTION, 2);
		expect(keptVote(memory).of(QUESTION)).toBe(2);
		keptVote(memory).keep(QUESTION, 'p-dani');
		expect(keptVote(memory).of(QUESTION)).toBe('p-dani');
	});

	it('keeps one vote at a time, under game-kit’s own key', () => {
		const memory = memoryOf();
		const kept = keptVote(memory);
		kept.keep(QUESTION, 2);
		kept.keep(QUESTION, 0);
		expect(kept.of(QUESTION)).toBe(0);
		const next = { game: 'quiz', key: '4@1762520034200' };
		kept.keep(next, 1);
		expect(kept.of(QUESTION)).toBeNull();
		expect(kept.of(next)).toBe(1);
		expect([...memory.held.keys()]).toEqual(['audienceVote']);
	});

	it('brings back nothing kept on another question, of another game, or as it opened again', () => {
		const memory = memoryOf();
		const kept = keptVote(memory);
		kept.keep(QUESTION, 2);
		expect(kept.of({ game: 'quiz', key: '4@1762520004200' })).toBeNull();
		expect(kept.of({ game: 'dilemma', key: QUESTION.key })).toBeNull();
		expect(kept.of({ game: 'quiz', key: '3@1762529994200' })).toBeNull();
	});

	it('keeps it while the screen stays on its question, and forgets it as it moves on', () => {
		const memory = memoryOf();
		const kept = keptVote(memory);
		kept.keep(QUESTION, 2);
		kept.follow(QUESTION);
		expect(kept.of(QUESTION)).toBe(2);
		// The question's reveal, or any screen with no question to vote on.
		kept.follow(null);
		expect(kept.of(QUESTION)).toBeNull();
		expect(holds(memory)).toBe(false);
		kept.keep(QUESTION, 2);
		kept.follow({ game: 'quiz', key: '4@1762520034200' });
		expect(holds(memory)).toBe(false);
	});

	it('forgets it where nothing shows as the player’s vote', () => {
		const memory = memoryOf();
		const kept = keptVote(memory);
		kept.keep(QUESTION, 2);
		kept.keep(QUESTION, null);
		expect(kept.of(QUESTION)).toBeNull();
		expect(holds(memory)).toBe(false);
	});

	it('reads anything off its shape as nothing, and forgets it', () => {
		for (const stored of [
			'not json',
			'null',
			'"2"',
			'{"game":"quiz","key":"3@1762520004200"}',
			'{"game":"quiz","key":"3@1762520004200","choice":{"index":2}}',
			'{"game":"quiz","key":3,"choice":2}',
		]) {
			const memory = memoryOf();
			memory.set('audienceVote', stored);
			const kept = keptVote(memory);
			expect(kept.of(QUESTION), stored).toBeNull();
			kept.follow(QUESTION);
			expect(holds(memory), stored).toBe(false);
		}
	});

	it('keeps nothing, and finds nothing, where the device keeps nothing', () => {
		const kept = keptVote(FORGETFUL);
		kept.keep(QUESTION, 2);
		expect(kept.of(QUESTION)).toBeNull();
		kept.follow(null);
	});

	it('never logs a vote', () => {
		const logs = (['debug', 'info', 'log', 'warn', 'error', 'trace'] as const).map((method) =>
			vi.spyOn(console, method),
		);
		const memory = memoryOf();
		const kept = keptVote(memory);
		kept.keep(QUESTION, 2);
		kept.of(QUESTION);
		kept.follow(QUESTION);
		kept.follow(null);
		memory.set('audienceVote', '{"game":"quiz","key":');
		kept.of(QUESTION);
		kept.follow(QUESTION);
		for (const log of logs) expect(log).not.toHaveBeenCalled();
	});
});
