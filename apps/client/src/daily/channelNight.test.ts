// When a group is offered the Daily Trivia for its Activity's channel: in its room's lobby, once the
// night has played three games as the room counts them, with someone else there; never while a game
// runs, in a public room, to the audience, or where the channel already gets it. The server is asked
// as the third game runs, so that the offer is there once it ends.
import type { RoomConnection, RoomConnectionState, RoomSnapshot } from '@partydita/core';
import type { GameState, RoomPlayer } from '@partydita/protocol';
import { describe, expect, it, vi } from 'vitest';
import type { RoomsState } from '../rooms';
import { followNightChannel, offersChannelIn } from './channelNight';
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

describe('followNightChannel', () => {
	/** A page in no room yet, and the way into one, which tells each change of it. */
	function follow() {
		let toRoom: ((state: RoomsState) => void) | undefined;
		let toStay: ((state: RoomConnectionState) => void) | undefined;
		const ask = vi.fn();
		const stop = followNightChannel({
			rooms: {
				subscribe(run) {
					toRoom = run;
					run({ kind: 'none' } as unknown as RoomsState);
					return () => {
						toRoom = undefined;
					};
				},
			},
			channel: { ask },
		});
		const enter = (room: RoomSnapshot): void => {
			const connection = {
				subscribe(run: (state: RoomConnectionState) => void) {
					toStay = run;
					run({ phase: 'in', room });
					return () => {
						toStay = undefined;
					};
				},
			} as unknown as RoomConnection;
			toRoom?.({ kind: 'room', connection } as unknown as RoomsState);
		};
		const tell = (room: RoomSnapshot): void => toStay?.({ phase: 'in', room });
		return { ask, stop, enter, tell };
	}

	it('asks the server as the third game runs, before the lobby offers it', () => {
		const { ask, enter, tell } = follow();
		enter(roomAt({ played: 0 }));
		tell(roomAt({ played: 1, game: QUIZ }));
		tell(roomAt({ played: 2 }));
		expect(ask).not.toHaveBeenCalled();
		tell(roomAt({ played: 2, game: QUIZ }));
		expect(ask).toHaveBeenCalled();
	});

	it('asks as a player comes into a night that far', () => {
		const { ask, enter } = follow();
		enter(roomAt({ played: 6 }));
		expect(ask).toHaveBeenCalled();
	});

	it('asks nothing in a public room, for the audience or alone, nor once stopped', () => {
		const { ask, stop, enter, tell } = follow();
		enter(roomAt({ open: true }));
		tell(roomAt({ audience: true }));
		tell(roomAt({ players: [person('luna')] }));
		stop();
		tell(roomAt());
		expect(ask).not.toHaveBeenCalled();
	});
});
