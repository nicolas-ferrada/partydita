import { describe, expect, it } from 'vitest';
import { FORGETFUL, type GameMemory } from './memory';
import { takeTip } from './tips';

function memory(): GameMemory & { readonly kept: Map<string, string> } {
	const kept = new Map<string, string>();
	return { kept, get: (key) => kept.get(key), set: (key, value) => void kept.set(key, value) };
}

describe('takeTip', () => {
	it('shows a tip the first time on this device, and remembers it', () => {
		const device = memory();
		expect(takeTip(device, 'vote')).toBe(true);
		expect(device.kept.get('tip.vote')).toBe('seen');
		expect(takeTip(device, 'vote')).toBe(false);
	});

	it('remembers each tip apart', () => {
		const device = memory();
		takeTip(device, 'vote');
		expect(takeTip(device, 'clue')).toBe(true);
	});

	it('shows it where the device keeps nothing, which the app keeps for the page', () => {
		expect(takeTip(FORGETFUL, 'vote')).toBe(true);
	});
});
