// The card after a game's news, as the room's messages bring it: what the player's last game gave
// them, as the server sent it; who else in the room went up a level, by the room's name for them,
// never the player themselves nor one no longer in the room; a game starting, which closes the card;
// gathered as it comes, and how long the card stays after its latest news.
import type { RoomSnapshot } from '@partydita/core';
import type {
	ProgressMessage,
	RoomEvent,
	RoomPlayer,
	RoomView,
	ServerMessage,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	heardIn,
	LONG_NEWS_MS,
	NO_NEWS,
	raisedLevel,
	SHORT_NEWS_MS,
	showsFor,
	withNews,
	type AfterGameNews,
} from './afterGameNews';

const LUNA = 'p-luna';
const BETO = 'p-beto';
const CARO = 'p-caro';
const PIXEL = '@bot:1';

const member = (id: string, name: string, level: number | null): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: id.startsWith('@bot:') ? 'bot' : 'web',
	avatar: null,
	character: null,
	level,
});

const VIEW: RoomView = {
	id: 'a3f9'.repeat(16),
	code: 'KMRT',
	seq: 4,
	step: 4,
	hostId: LUNA,
	players: [member(LUNA, 'Luna', 7), member(BETO, 'Beto', 8), member(CARO, 'Caro', 3)],
	contentLocale: 'en',
	selectedGame: null,
	game: null,
	lastResult: null,
	session: { played: 1, since: null, awardsFrom: 5 },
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
};

const ROOM: RoomSnapshot = {
	you: LUNA,
	seq: 4,
	view: VIEW,
	private: null,
	online: [LUNA, BETO, CARO],
};

const PROGRESS: ProgressMessage = {
	t: 'progress',
	game: 'quiz',
	xp: 12,
	levelFrom: 7,
	level: 7,
	into: 27,
	needed: 120,
	unlocked: [],
};

const fx = (...events: RoomEvent[]): ServerMessage => ({ t: 'fx', cid: null, by: null, events });
const state = (...events: RoomEvent[]): ServerMessage => ({
	t: 'state',
	seq: 5,
	cid: null,
	by: null,
	events,
	view: VIEW,
});
const levelUp = (id: string, level: number): RoomEvent => ({
	type: 'level_up',
	data: { id, level },
});

describe('what a room’s message brings to the card', () => {
	it('brings what the game gave the player, as the server sent it', () => {
		expect(heardIn(PROGRESS, ROOM)).toEqual([{ kind: 'mine', progress: PROGRESS }]);
		expect(heardIn(PROGRESS, undefined)).toEqual([{ kind: 'mine', progress: PROGRESS }]);
	});

	it('brings someone else’s level up by the room’s name for them, from a state and an fx', () => {
		const beto = { kind: 'other', levelUp: { id: BETO, name: 'Beto', level: 8 } };
		expect(heardIn(fx(levelUp(BETO, 8)), ROOM)).toEqual([beto]);
		expect(heardIn(state(levelUp(BETO, 8)), ROOM)).toEqual([beto]);
	});

	it('brings each of several level ups in the order the room told them', () => {
		expect(heardIn(fx(levelUp(CARO, 4), levelUp(BETO, 8)), ROOM)).toEqual([
			{ kind: 'other', levelUp: { id: CARO, name: 'Caro', level: 4 } },
			{ kind: 'other', levelUp: { id: BETO, name: 'Beto', level: 8 } },
		]);
	});

	it('leaves out the player’s own level up, which what the game gave them says', () => {
		expect(heardIn(fx(levelUp(LUNA, 8)), ROOM)).toEqual([]);
	});

	it('leaves out one no longer in the room, and any level up with no room to name them', () => {
		expect(heardIn(fx(levelUp('p-gone', 3)), ROOM)).toEqual([]);
		expect(heardIn(fx(levelUp(BETO, 8)), undefined)).toEqual([]);
	});

	it('brings a game starting, which closes the card', () => {
		const started: RoomEvent = { type: 'game_started', data: { gameId: 'quiz', players: [LUNA] } };
		expect(heardIn(fx(started), ROOM)).toEqual([{ kind: 'start' }]);
		expect(heardIn(state(started), ROOM)).toEqual([{ kind: 'start' }]);
	});

	it('skips an event off the API’s shape, and every other event and message', () => {
		const offShape: RoomEvent = { type: 'level_up', data: { id: BETO } };
		const ended: RoomEvent = {
			type: 'game_ended',
			data: { gameId: 'quiz', scores: {}, reason: 'completed' },
		};
		expect(heardIn(fx(offShape, levelUp(CARO, 4), ended), ROOM)).toEqual([
			{ kind: 'other', levelUp: { id: CARO, name: 'Caro', level: 4 } },
		]);
		expect(heardIn({ t: 'presence', online: [LUNA] }, ROOM)).toEqual([]);
		expect(heardIn({ t: 'ack', cid: 'c-1' }, ROOM)).toEqual([]);
	});

	it('names no bot, which has no profile to go up in', () => {
		const withBot: RoomSnapshot = {
			...ROOM,
			view: { ...VIEW, players: [...VIEW.players, member(PIXEL, 'Pixel', null)] },
		};
		expect(heardIn(fx(levelUp(PIXEL, 2)), withBot)).toEqual([]);
	});
});

describe('the card’s news, gathered', () => {
	const beto = { id: BETO, name: 'Beto', level: 8 };
	const caro = { id: CARO, name: 'Caro', level: 4 };

	it('keeps the latest of what the player’s games gave them', () => {
		const first = withNews(NO_NEWS, { kind: 'mine', progress: PROGRESS });
		const next = { ...PROGRESS, xp: 20 };
		expect(withNews(first, { kind: 'mine', progress: next })).toEqual({ mine: next, others: [] });
	});

	it('adds each other level up after the last, and one of the same player in their place', () => {
		let news: AfterGameNews = withNews(NO_NEWS, { kind: 'other', levelUp: beto });
		news = withNews(news, { kind: 'other', levelUp: caro });
		expect(news.others).toEqual([beto, caro]);
		news = withNews(news, { kind: 'other', levelUp: { ...beto, level: 9 } });
		expect(news.others).toEqual([{ ...beto, level: 9 }, caro]);
	});

	it('keeps what the game gave the player beside the others’ level ups', () => {
		const news = withNews(withNews(NO_NEWS, { kind: 'mine', progress: PROGRESS }), {
			kind: 'other',
			levelUp: beto,
		});
		expect(news).toEqual({ mine: PROGRESS, others: [beto] });
	});
});

describe('how long the card stays', () => {
	const up = { ...PROGRESS, levelFrom: 7, level: 8, into: 3, needed: 135 };

	it('tells a level up from the levels before and after', () => {
		expect(raisedLevel(up)).toBe(true);
		expect(raisedLevel(PROGRESS)).toBe(false);
	});

	it('stays 7 s with the player’s level up or an achievement, as the production client’s', () => {
		expect(LONG_NEWS_MS).toBe(7_000);
		expect(showsFor({ mine: up, others: [] })).toBe(LONG_NEWS_MS);
		expect(showsFor({ mine: { ...PROGRESS, unlocked: ['detective'] }, others: [] })).toBe(
			LONG_NEWS_MS,
		);
		expect(showsFor({ mine: up, others: [{ id: BETO, name: 'Beto', level: 8 }] })).toBe(
			LONG_NEWS_MS,
		);
	});

	it('stays 5 s otherwise, others’ level ups alone included', () => {
		expect(SHORT_NEWS_MS).toBe(5_000);
		expect(showsFor({ mine: PROGRESS, others: [] })).toBe(SHORT_NEWS_MS);
		expect(showsFor({ mine: null, others: [{ id: BETO, name: 'Beto', level: 8 }] })).toBe(
			SHORT_NEWS_MS,
		);
	});
});
