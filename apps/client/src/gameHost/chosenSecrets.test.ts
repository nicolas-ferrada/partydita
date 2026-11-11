import { UNAVAILABLE } from '@partydita/core';
import type { GameSnapshot } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { createSecretGames } from '../secretGames';
import { chosenSecrets } from './chosenSecrets';
import { createStore } from './store';

/** A round's room as the match hands it in, in streamer mode where the match is. */
const roundRoom = (step: number, streamerMode = true): GameSnapshot => ({
	phase: 'turns',
	deadline: 60_000,
	step,
	view: { hand: 1 },
	private: { hand: ['7h', 'Kd'] },
	seats: [],
	you: 'beto',
	host: 'ana',
	watching: false,
	live: true,
	started: false,
	asRound: true,
	...(streamerMode ? { streamerMode } : {}),
});

function setUp(first = roundRoom(3)) {
	const match = createStore(first);
	const choice = createSecretGames(UNAVAILABLE);
	return { match, choice, room: chosenSecrets(match, 'twenty_one', choice) };
}

describe('chosenSecrets', () => {
	it('is the match’s room as it is where the player keeps the game’s secrets in the card', () => {
		const { match, room } = setUp();
		expect(room.state).toBe(match.state);
		expect(room.state.streamerMode).toBe(true);
	});

	it('is out of streamer mode where the player shows the game’s secrets, and only that', () => {
		const { match, choice, room } = setUp();
		choice.set('twenty_one', false);
		expect(room.state).toEqual({ ...match.state, streamerMode: false });
		choice.set('rate', false);
		choice.set('twenty_one', true);
		expect(room.state).toBe(match.state);
	});

	it('is out of streamer mode where the match is, whatever the player chose', () => {
		const { match, choice, room } = setUp(roundRoom(3, false));
		expect(room.state).toBe(match.state);
		choice.set('twenty_one', false);
		expect(room.state).toBe(match.state);
		expect(room.state.streamerMode).toBeUndefined();
	});

	it('is one room for each of the match’s, however often it’s read', () => {
		const { choice, room } = setUp();
		choice.set('twenty_one', false);
		const read = room.state;
		expect(room.state).toBe(read);
		const told: GameSnapshot[] = [];
		room.subscribe((now) => told.push(now));
		expect(told).toEqual([read]);
		expect(told[0]).toBe(read);
	});

	it('tells the round each change of the match’s room, and of the player’s choice for its game, at once', () => {
		const { match, choice, room } = setUp();
		const told: (boolean | undefined)[] = [];
		room.subscribe((now) => told.push(now.streamerMode));
		choice.set('twenty_one', false);
		choice.set('impostor', false);
		match.set(roundRoom(4));
		choice.set('twenty_one', true);
		match.set(roundRoom(5, false));
		choice.set('twenty_one', false);
		expect(told).toEqual([true, false, false, true, undefined]);
		expect(room.state.step).toBe(5);
	});

	it('tells a round that went nothing more of the player’s choice', () => {
		const { choice, room } = setUp();
		const told: (boolean | undefined)[] = [];
		room.subscribe((now) => told.push(now.streamerMode));
		room.hold();
		choice.set('twenty_one', false);
		expect(told).toEqual([true]);
		expect(room.state.streamerMode).toBe(true);
	});

	it('stops telling a subscriber that let go', () => {
		const { match, choice, room } = setUp();
		const told: GameSnapshot[] = [];
		room.subscribe((now) => told.push(now))();
		choice.set('twenty_one', false);
		match.set(roundRoom(4));
		expect(told).toHaveLength(1);
	});
});
