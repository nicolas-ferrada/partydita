import type { LobbyMember } from '@partydita/game-kit';
import { SHUFFLE_WHEEL } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { fewestPlayers, playersOf } from './fewest';

const member = (id: string, extra: Partial<LobbyMember> = {}): LobbyMember => ({
	id,
	name: id,
	avatar: null,
	host: false,
	away: false,
	watching: false,
	you: false,
	bot: false,
	level: null,
	...extra,
});

describe('fewestPlayers', () => {
	it('is what two of the games on need: the second fewest', () => {
		expect(fewestPlayers(['twenty_one', 'doodle_chain'])).toBe(3);
		expect(fewestPlayers(['impostor', 'rate'])).toBe(3);
		expect(fewestPlayers(['twenty_one', 'quiz', 'doodle_chain'])).toBe(2);
		expect(fewestPlayers(['impostor', 'rate', 'quiz'])).toBe(3);
	});

	it('is the Zapping’s own two with every game on', () => {
		expect(fewestPlayers(SHUFFLE_WHEEL)).toBe(2);
	});

	it('counts a game this app doesn’t know as the Zapping’s own fewest, and never goes under it', () => {
		expect(fewestPlayers(['impostor', 'newer_game'])).toBe(3);
		expect(fewestPlayers(['quiz'])).toBe(2);
		expect(fewestPlayers([])).toBe(2);
	});
});

describe('playersOf', () => {
	const bots = { more: true, watch: false };

	it('counts the people here and the bots', () => {
		const members = [member('sol'), member('luna'), member('@bot:1', { bot: true })];
		expect(playersOf({ members, bots })).toBe(3);
	});

	it('leaves out whoever is away or watching', () => {
		const members = [
			member('sol'),
			member('luna', { away: true }),
			member('rio', { watching: true }),
		];
		expect(playersOf({ members, bots })).toBe(1);
	});

	it('leaves out the bots where they would watch', () => {
		const members = [member('sol'), member('luna'), member('@bot:1', { bot: true })];
		expect(playersOf({ members, bots: { more: true, watch: true } })).toBe(2);
	});
});
