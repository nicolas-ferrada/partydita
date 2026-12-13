import type { ActionOutcome } from '@partydita/core';
import {
	ADD_BOT_ERROR_CODES,
	addBot,
	OPEN_AWARDS_ERROR_CODES,
	REMOVE_BOT_ERROR_CODES,
	removeBot,
	SELECT_GAME_ERROR_CODES,
	selectGame,
	SET_LOCALE_ERROR_CODES,
	START_GAME_ERROR_CODES,
	startGame,
	type AckMessage,
	type Action,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createLobbyRequests, refusalOf, type LobbyState } from './lobbyRequests';

type Ask = 'options' | 'locale' | 'bots' | 'start';

const ACK: AckMessage = { t: 'ack', cid: 'cid-1' };
const DONE: ActionOutcome = { ok: true, answer: ACK };
const refused = (code: string): ActionOutcome => ({ ok: false, why: 'refused', code });

/** Lets the requests take in what settled. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * A room that takes each action and answers it once the test says how it went, and the lobby's
 * requests to it.
 */
function setUp() {
	const sent: Action<string>[] = [];
	const waiting: ((outcome: ActionOutcome) => void)[] = [];
	const retried: string[] = [];
	const requests = createLobbyRequests<Ask>((action) => {
		sent.push(action);
		return new Promise((resolve) => waiting.push(resolve));
	});
	const states: LobbyState<Ask>[] = [];
	requests.subscribe((state) => states.push(state));
	return {
		requests,
		sent,
		states,
		retried,
		/** Answers the oldest action still waiting, and lets the requests take it in. */
		async answer(outcome: ActionOutcome) {
			const answer = waiting.shift();
			if (!answer) throw new Error('No action waits for an answer');
			answer(outcome);
			await settle();
		},
		/** Leaves the oldest action with no answer: trying again records its type. */
		async unanswered() {
			const answer = waiting.shift();
			if (!answer) throw new Error('No action waits for an answer');
			const type = sent[sent.length - 1]?.type ?? '';
			answer({
				ok: false,
				why: 'timed_out',
				retry: () => {
					retried.push(type);
					return new Promise((resolve) => waiting.push(resolve));
				},
			});
			await settle();
		},
	};
}

/** A game's options, in a shape of its own: what a game's lobby picks for it. */
interface Options {
	readonly rounds: number;
	readonly topic: string;
}

const HELD: Options = { rounds: 2, topic: 'any' };

/**
 * A room holding a game with `held`, which takes each pick once the test says so: its next view
 * holds the options as sent, before the answer, as the room's `state` comes before its outcome.
 */
function pickingRoom(held: Options = HELD) {
	let options = held;
	const sent: Action<string>[] = [];
	const takes: (() => void)[] = [];
	const requests = createLobbyRequests<Ask>((action) => {
		sent.push(action);
		return new Promise((resolve) =>
			takes.push(() => {
				options = (action.payload as { readonly options: Options }).options;
				resolve(DONE);
			}),
		);
	});
	/** Picks the game with `change` over the options the room holds when the pick's turn comes. */
	const change = (change: Partial<Options>) => () => ({
		...selectGame('quiz'),
		payload: { gameId: 'quiz', options: { ...options, ...change } },
	});
	return {
		requests,
		sent,
		change,
		holds: (change: Partial<Options>) => () =>
			Object.entries(change).every(([key, value]) => options[key as keyof Options] === value),
		options: () => options,
		/** The room takes the oldest pick still waiting, and the requests take its answer in. */
		async take() {
			const next = takes.shift();
			if (!next) throw new Error('No pick waits for the room');
			next();
			await settle();
		},
	};
}

describe('a lobby’s requests', () => {
	it('send each ask to the room, and say what’s on its way until it’s answered', async () => {
		const { requests, sent, answer } = setUp();
		requests.send('start', startGame);
		expect(sent.map((action) => action.type)).toEqual(['room.start']);
		expect(requests.state.waiting).toEqual(['start']);
		await answer(DONE);
		expect(requests.state).toEqual({ waiting: [], note: undefined });
	});

	it('send a quick run of asks one at a time, in order, each over the room the one before left', async () => {
		const { requests, sent, take, change, options } = pickingRoom();
		requests.send('options', change({ topic: 'animals' }));
		requests.send('options', change({ rounds: 5 }));
		// The second waits for the first's answer.
		expect(sent).toHaveLength(1);
		expect(requests.state.waiting).toEqual(['options', 'options']);

		await take();
		expect(sent).toHaveLength(2);
		expect(sent[1]?.payload).toEqual({ gameId: 'quiz', options: { rounds: 5, topic: 'animals' } });

		await take();
		expect(options()).toEqual({ rounds: 5, topic: 'animals' });
		expect(requests.state.waiting).toEqual([]);
	});

	it('let the last pick win, even one back to what the room held before the others', async () => {
		const { requests, take, change, holds, options } = pickingRoom();
		const pick = (rounds: number) =>
			requests.pick('options', holds({ rounds }), change({ rounds }));
		// Two rounds are held: five, then two again before the room answers.
		pick(5);
		pick(2);
		await take();
		await take();
		expect(options()).toEqual(HELD);
		expect(requests.state.waiting).toEqual([]);
	});

	it('send nothing for a pick the room already holds, while nothing is on its way', async () => {
		const { requests, sent, change, holds } = pickingRoom();
		requests.pick('options', holds({ rounds: 2 }), change({ rounds: 2 }));
		await settle();
		expect(sent).toEqual([]);
		expect(requests.state.waiting).toEqual([]);
	});

	it('say why the room refused an ask, until the next one', async () => {
		const { requests, answer } = setUp();
		requests.send('start', startGame);
		await answer(refused('not_enough_players'));
		expect(requests.state.note).toEqual({ kind: 'refused', text: 'lobby.notEnough' });

		requests.send('bots', addBot);
		expect(requests.state.note).toBeUndefined();
	});

	it('keep a refusal while an ask sent with it goes through', async () => {
		const { requests, answer } = setUp();
		requests.send('bots', addBot);
		requests.send('start', startGame);
		await answer(refused('too_many_bots'));
		await answer(DONE);
		expect(requests.state.note).toEqual({ kind: 'refused', text: 'lobby.tooManyBots' });
	});

	it('send nothing for options the room wouldn’t take, and say they can’t be used', async () => {
		const { requests, sent } = setUp();
		// As a game's builder gives for an option out of the range the server takes.
		requests.send('options', () => null);
		await settle();
		expect(sent).toEqual([]);
		expect(requests.state).toEqual({
			waiting: [],
			note: { kind: 'refused', text: 'lobby.badOptions' },
		});
	});

	it('send an ask with no answer again, as the same action, on a press', async () => {
		const { requests, sent, unanswered, retried, answer } = setUp();
		requests.send('bots', () => removeBot('@bot:2'));
		await unanswered();
		expect(requests.state.note).toEqual({ kind: 'unanswered' });

		requests.retry();
		expect(retried).toEqual(['room.remove_bot']);
		expect(sent).toHaveLength(1);
		expect(requests.state).toEqual({ waiting: ['bots'], note: undefined });
		await answer(DONE);
		expect(requests.state).toEqual({ waiting: [], note: undefined });
	});

	it('don’t send an ask with no answer again once a later one went', async () => {
		const { requests, unanswered, retried, answer } = setUp();
		requests.send('bots', addBot);
		requests.send('start', startGame);
		await unanswered();
		// The start went after it, built from the room as it was: the bot can't go again behind it.
		expect(requests.state.note).toBeUndefined();
		await answer(DONE);
		requests.retry();
		expect(retried).toEqual([]);
	});

	it('tell each change to whoever follows them', async () => {
		const { requests, states, answer } = setUp();
		requests.send('start', startGame);
		await answer(refused('in_game'));
		expect(states.map((state) => state.waiting)).toEqual([[], ['start'], []]);
		expect(states.at(-1)?.note).toEqual({ kind: 'refused', text: 'lobby.inGame' });
	});
});

describe('why the room refused a lobby’s ask', () => {
	// Every code the lobby's actions may be refused with besides any action's.
	const codes = [
		...new Set([
			...SELECT_GAME_ERROR_CODES,
			...SET_LOCALE_ERROR_CODES,
			...START_GAME_ERROR_CODES,
			...ADD_BOT_ERROR_CODES,
			...REMOVE_BOT_ERROR_CODES,
			...OPEN_AWARDS_ERROR_CODES,
		]),
	];

	it.each(codes)('says %s in its own words', (code) => {
		expect(refusalOf(code)).not.toBe('failure.unexpected');
	});

	it('says each code differently', () => {
		expect(new Set(codes.map(refusalOf)).size).toBe(codes.length);
	});

	it('says each one the player can act on', () => {
		expect(refusalOf('not_enough_players')).toBe('lobby.notEnough');
		expect(refusalOf('too_many_players')).toBe('lobby.tooMany');
		expect(refusalOf('too_many_bots')).toBe('lobby.tooManyBots');
		expect(refusalOf('room_full')).toBe('lobby.roomFull');
		expect(refusalOf('not_host')).toBe('lobby.notHost');
		expect(refusalOf('in_game')).toBe('lobby.inGame');
		expect(refusalOf('bad_options')).toBe('lobby.badOptions');
		expect(refusalOf('no_awards_yet')).toBe('lobby.noAwardsYet');
		expect(refusalOf('moving')).toBe('lobby.moving');
		expect(refusalOf('public_room')).toBe('kit.refused.publicRoom');
	});

	it('asks to wait after too many asks', () => {
		expect(refusalOf('rate_limited')).toBe('failure.wait');
	});

	it('is unexpected for a code this app doesn’t know', () => {
		expect(refusalOf('lobby_on_fire')).toBe('failure.unexpected');
		expect(refusalOf('constructor')).toBe('failure.unexpected');
	});
});
