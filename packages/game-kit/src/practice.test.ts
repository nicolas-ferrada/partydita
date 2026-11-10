// When a game's lobby warns that the game would be practice: only where bots would play it, and
// fewer people than count would, counting only the people who'd play.
import { PEOPLE_TO_COUNT_WITH_BOTS } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { LobbyBots, LobbyMember } from './lobby';
import { wouldBePractice } from './practice';

const member = (id: string, extra: Partial<LobbyMember> = {}): LobbyMember => ({
	id,
	name: id,
	avatar: null,
	host: false,
	away: false,
	watching: false,
	you: false,
	bot: false,
	level: 1,
	...extra,
});

const LUNA = member('p-luna', { host: true, you: true });
const SOL = member('p-sol');
const BOT = member('@bot:1', { bot: true, level: null });
const PLAY: LobbyBots = { more: true, watch: false };
const WATCH: LobbyBots = { more: true, watch: true };

describe('a game alone with bots', () => {
	it('is practice for one person with a bot that plays it', () => {
		expect(wouldBePractice([LUNA, BOT], PLAY)).toBe(true);
		expect(wouldBePractice([LUNA, BOT, { ...BOT, id: '@bot:2' }], PLAY)).toBe(true);
	});

	it('isn’t with as many people as the API’s contract counts', () => {
		const people = Array.from({ length: PEOPLE_TO_COUNT_WITH_BOTS }, (_, index) =>
			member(`p-${index}`),
		);
		expect(wouldBePractice([...people, BOT], PLAY)).toBe(false);
		expect(wouldBePractice([LUNA, SOL, BOT], PLAY)).toBe(false);
	});

	it('isn’t where bots only watch the game', () => {
		expect(wouldBePractice([LUNA, BOT], WATCH)).toBe(false);
	});

	it('isn’t without bots, alone or not', () => {
		expect(wouldBePractice([LUNA], PLAY)).toBe(false);
		expect(wouldBePractice([LUNA, SOL], PLAY)).toBe(false);
	});

	it('isn’t while the room tells no bots, as it can’t say whether they’d play', () => {
		expect(wouldBePractice([LUNA, BOT], null)).toBe(false);
	});

	it('counts neither one who’s away nor one who watches as a person who’d play', () => {
		expect(wouldBePractice([LUNA, { ...SOL, away: true }, BOT], PLAY)).toBe(true);
		expect(wouldBePractice([LUNA, { ...SOL, watching: true }, BOT], PLAY)).toBe(true);
	});
});
