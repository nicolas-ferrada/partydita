import type { RoomSnapshot } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { CardsState } from './communityCards';
import { HALFWAY, RESULT, TODAY } from './daily/fixtures';
import { statusAfter, type DailyCard } from './daily/dailyStatus';
import { GAMES } from './gameHost/registry';
import { roomCard } from './roomCard';

const person = (id: string): RoomPlayer => ({
	id,
	name: id,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/**
 * Luna alone in her room's lobby, or with Sol, after `last`, the game that ended last; a public
 * room where `open`.
 */
function lobby({
	alone = true,
	last,
	open = false,
}: { alone?: boolean; last?: string; open?: boolean } = {}): RoomSnapshot {
	const players = alone ? [person('luna')] : [person('luna'), person('sol')];
	const view: RoomView = {
		id: 'room-1',
		code: 'QX7P',
		seq: 1,
		step: 0,
		hostId: 'luna',
		contentLocale: 'en',
		...(open ? { public: true } : {}),
		players,
		selectedGame: null,
		game: null,
		lastResult: last === undefined ? null : { gameId: last, scores: {}, winners: [], at: 1 },
		session: { played: 0, since: null, awardsFrom: 5 },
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
	};
	return { you: 'luna', seq: 1, view, private: null, online: players.map(({ id }) => id) };
}

const FRESH: CardsState = { closed: new Set(), shownIn: new Map() };
const UNPLAYED: DailyCard = { kind: 'today', status: TODAY };
const LEFT_HALFWAY: DailyCard = { kind: 'today', status: HALFWAY };
const DONE: DailyCard = { kind: 'today', status: statusAfter(RESULT) };

const cardIn = (room: RoomSnapshot, daily: DailyCard, cards: CardsState = FRESH) =>
	roomCard(room, 'room-1', GAMES, cards, daily);

describe('roomCard', () => {
	it('is the Daily Trivia’s while today’s play isn’t finished, over the community’s', () => {
		expect(cardIn(lobby(), UNPLAYED)).toBe('daily');
		expect(cardIn(lobby(), LEFT_HALFWAY)).toBe('daily');
		expect(cardIn(lobby({ last: 'awards' }), UNPLAYED)).toBe('daily');
	});

	it('is the community’s once today’s play is finished', () => {
		expect(cardIn(lobby(), DONE)).toBe('waiting');
		expect(cardIn(lobby({ last: 'awards' }), DONE)).toBe('night');
	});

	it('is the finished play’s where none of the community’s shows', () => {
		const closed: CardsState = { ...FRESH, closed: new Set(['night', 'waiting']) };
		expect(cardIn(lobby(), DONE, closed)).toBe('daily');
		const elsewhere: CardsState = { ...FRESH, shownIn: new Map([['waiting', 'room-2']]) };
		expect(cardIn(lobby(), DONE, elsewhere)).toBe('daily');
	});

	it('is the community’s where the server has no Daily Trivia today, or before it’s known', () => {
		expect(cardIn(lobby(), { kind: 'off' })).toBe('waiting');
		expect(cardIn(lobby(), { kind: 'unknown' })).toBe('waiting');
		expect(cardIn(lobby(), { kind: 'off' }, { ...FRESH, closed: new Set(['waiting']) })).toBe(
			undefined,
		);
	});

	it('is the night’s alone, in a room that doesn’t wait for players', () => {
		expect(cardIn(lobby({ alone: false, last: 'awards' }), UNPLAYED)).toBe('night');
		expect(cardIn(lobby({ alone: false }), UNPLAYED)).toBeUndefined();
	});

	it('is the Daily Trivia’s in a public room’s lobby with others in it, as in a room that waits', () => {
		const open = lobby({ alone: false, open: true });
		expect(cardIn(open, UNPLAYED)).toBe('daily');
		expect(cardIn(open, LEFT_HALFWAY)).toBe('daily');
		expect(cardIn(lobby({ alone: false, last: 'awards', open: true }), UNPLAYED)).toBe('daily');
		expect(cardIn(lobby({ alone: false, last: 'awards', open: true }), DONE)).toBe('night');
		expect(cardIn(open, DONE)).toBe('daily');
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		expect(cardIn({ ...open, view: { ...open.view, game } }, UNPLAYED)).toBeUndefined();
	});

	it('is none to the room’s audience, nor while a game runs', () => {
		const room = lobby({ last: 'awards' });
		expect(cardIn({ ...room, you: 'zoe', audience: { points: 0 } }, UNPLAYED)).toBeUndefined();
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		expect(cardIn({ ...room, view: { ...room.view, game } }, UNPLAYED)).toBeUndefined();
	});
});
