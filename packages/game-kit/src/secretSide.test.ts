import { describe, expect, it } from 'vitest';
import { FORGETFUL, type GameMemory } from './memory';
import { isUp, keepSide } from './secretSide';

/** A memory that keeps what it's given, as a device's. */
const keeping = (): GameMemory => {
	const kept = new Map<string, string>();
	return { get: (key) => kept.get(key), set: (key, value) => void kept.set(key, value) };
};

describe('the secret card’s side', () => {
	it('is down until the player first turns it up', () => {
		expect(isUp(keeping())).toBe(false);
		expect(isUp(FORGETFUL)).toBe(false);
	});

	it('stays the way the player last turned it', () => {
		const memory = keeping();
		keepSide(memory, true);
		expect(isUp(memory)).toBe(true);
		keepSide(memory, false);
		expect(isUp(memory)).toBe(false);
	});
});
