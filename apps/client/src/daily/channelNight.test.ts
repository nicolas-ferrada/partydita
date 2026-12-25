// When a group is offered the Daily Trivia for its Activity's channel: in its room's lobby, once the
// night has played three games as the room counts them, with someone else there; never while a game
// runs, in a public room, to the audience, or where the channel already gets it. The server is asked
// from the group's first lobby on, so that the offer is there once the third game ends.
import type { RoomSnapshot } from '@partydita/core';
import type { GameState, RoomPlayer } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { isGroupIn, offersChannelIn } from './channelNight';
import type { DailyCard } from './dailyStatus';
import { TODAY } from './fixtures';

const QUIZ: GameState = { id: 'quiz', phase: 'question', deadline: null, view: {} };
const UNKNOWN: DailyCard = { kind: 'unknown' };

const person = (id: string, platform = 'web'): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform,
	avatar: null,
	character: null,
	level: 1,
});

interface Night {
	readonly played?: number;
	readonly players?: readonly RoomPlayer[];
	readonly game?: GameState | null;
	readonly audience?: boolean;
	readonly open?: boolean;
}

/** Luna's room with Sol, `played` games into its night, as she sees it. */
function roomAt({
	played = 3,
	players = [person('luna'), person('sol')],
	game = null,
	audience = false,
	open = false,
}: Night = {}): RoomSnapshot {
	return {
		you: 'luna',
		seq: 1,
		view: {
			id: 'd7'.repeat(32),
			code: 'KMRT',
			seq: 1,
			step: 0,
			hostId: 'luna',
			contentLocale: 'en',
			...(open ? { public: true } : {}),
			players,
			selectedGame: null,
			game,
			lastResult: null,
			session: { played, since: null, awardsFrom: 5 },
			audience: {
				top: [],
				last: null,
				invite: null,
				first: false,
				count: 0,
				hands: [],
				seats: 0,
				hostPicks: false,
			},
			bots: { max: 3, seats: 0, humansOnly: [] },
		},
		private: null,
		online: players.map(({ id }) => id),
		...(audience ? { audience: { points: 0 } } : {}),
	};
}

describe('offersChannelIn', () => {
	it('is on in the lobby from the night’s third game on', () => {
		expect(
			[0, 1, 2, 3, 4, 9].map((played) => offersChannelIn(roomAt({ played }), UNKNOWN)),
		).toEqual([false, false, false, true, true, true]);
	});

	it('is off while a game runs, in a public room and to the audience', () => {
		expect(offersChannelIn(roomAt({ game: QUIZ }), UNKNOWN)).toBe(false);
		expect(offersChannelIn(roomAt({ open: true }), UNKNOWN)).toBe(false);
		expect(offersChannelIn(roomAt({ audience: true }), UNKNOWN)).toBe(false);
	});

	it('takes another person in the room, whom a bot is not', () => {
		const alone = [person('luna')];
		expect(offersChannelIn(roomAt({ players: alone }), UNKNOWN)).toBe(false);
		const withBot = [...alone, person('@bot:1', 'bot')];
		expect(offersChannelIn(roomAt({ players: withBot }), UNKNOWN)).toBe(false);
	});

	it('is off where today’s status says the channel already gets it', () => {
		expect(offersChannelIn(roomAt(), { kind: 'today', status: TODAY })).toBe(true);
		expect(offersChannelIn(roomAt(), { kind: 'today', status: { ...TODAY, here: true } })).toBe(
			false,
		);
	});
});

describe('isGroupIn', () => {
	it('is so from the first lobby with another person in it, for the server to be asked in time', () => {
		expect(isGroupIn(roomAt({ played: 0 }))).toBe(true);
		expect(isGroupIn(roomAt({ played: 0, game: QUIZ }))).toBe(true);
	});

	it('is not so alone, with a bot, in a public room or for the audience', () => {
		const alone = [person('luna')];
		expect(isGroupIn(roomAt({ players: alone }))).toBe(false);
		expect(isGroupIn(roomAt({ players: [...alone, person('@bot:1', 'bot')] }))).toBe(false);
		expect(isGroupIn(roomAt({ open: true }))).toBe(false);
		expect(isGroupIn(roomAt({ audience: true }))).toBe(false);
	});
});
