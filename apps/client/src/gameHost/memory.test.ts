import type { Platform } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { gameMemories } from './memory';

function deviceStorage(): Platform['storage'] & { readonly kept: Map<string, string> } {
	const kept = new Map<string, string>();
	return {
		available: true,
		kept,
		get: (key) => kept.get(key),
		set: (key, value) => {
			kept.set(key, value);
			return true;
		},
	};
}

describe('gameMemories', () => {
	it('keeps each game’s values on the device, under the game’s name', () => {
		const storage = deviceStorage();
		gameMemories(storage)('impostor').set('tip.vote', 'seen');
		expect(storage.kept.get('game.impostor.tip.vote')).toBe('seen');
		expect(gameMemories(storage)('impostor').get('tip.vote')).toBe('seen');
	});

	it('keeps one game’s values from another', () => {
		const memories = gameMemories(deviceStorage());
		memories('impostor').set('tip.vote', 'seen');
		expect(memories('quiz').get('tip.vote')).toBeUndefined();
	});

	it('keeps them for the page where the device keeps nothing', () => {
		const blocked: Platform['storage'] = { available: false };
		const memories = gameMemories(blocked);
		memories('impostor').set('tip.clue', 'seen');
		expect(memories('impostor').get('tip.clue')).toBe('seen');
		const full: Platform['storage'] = { available: true, get: () => undefined, set: () => false };
		const page = gameMemories(full);
		page('impostor').set('tip.clue', 'seen');
		expect(page('impostor').get('tip.clue')).toBe('seen');
	});
});
