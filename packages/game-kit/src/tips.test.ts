import { describe, expect, it } from 'vitest';
import { FORGETFUL, type GameMemory } from './memory';
import { createTipShow, type TipLook } from './tipShow';
import { takeTip } from './tips';

function memory(): GameMemory & { readonly kept: Map<string, string> } {
	const kept = new Map<string, string>();
	return { kept, get: (key) => kept.get(key), set: (key, value) => void kept.set(key, value) };
}

const PLAYER = { inAudience: false };
const AUDIENCE = { inAudience: true };

describe('takeTip', () => {
	it('shows a tip the first time on this device, and remembers it', () => {
		const device = memory();
		expect(takeTip(device, 'vote', PLAYER)).toBe(true);
		expect(device.kept.get('tip.vote')).toBe('seen');
		expect(takeTip(device, 'vote', PLAYER)).toBe(false);
	});

	it('remembers each tip apart', () => {
		const device = memory();
		takeTip(device, 'vote', PLAYER);
		expect(takeTip(device, 'clue', PLAYER)).toBe(true);
	});

	it('shows it where the device keeps nothing, which the app keeps for the page', () => {
		expect(takeTip(FORGETFUL, 'vote', PLAYER)).toBe(true);
	});

	it('shows none in the audience, nor counts it as seen, so that a player still gets it', () => {
		const device = memory();
		expect(takeTip(device, 'vote', AUDIENCE)).toBe(false);
		expect(takeTip(FORGETFUL, 'vote', AUDIENCE)).toBe(false);
		expect(device.kept.size).toBe(0);
		expect(takeTip(device, 'vote', PLAYER)).toBe(true);
	});

	it('leaves a tip hidden in the audience as its moment comes, as a tip on screen takes it', () => {
		const device = memory();
		const looks: TipLook[] = [];
		const tip = createTipShow({
			hold: () => 7_000,
			take: () => takeTip(device, 'vote', AUDIENCE),
			timers: { setTimeout: () => 0, clearTimeout() {} },
			show: (look) => looks.push(look),
		});
		tip.see({ when: true, done: false });
		tip.see({ when: true, done: true });
		expect(looks.every((look) => !look.room && !look.visible)).toBe(true);
		expect(device.kept.size).toBe(0);
	});
});
