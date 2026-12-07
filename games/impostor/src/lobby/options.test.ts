import type { LobbySnapshot } from '@partydita/game-kit';
import type { ImpostorOptions } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { changeImpostor, holdsImpostor, IMPOSTOR, impostorOptionsOf } from './options';

/** The Impostor's options as the room holds them, defaults filled in. */
const HELD: ImpostorOptions = {
	category: 'mix',
	region: '',
	rounds: 0,
	laps: 0,
	turnSec: 0,
	discussionSec: 60,
	voteSec: 30,
	timeScale: 1,
	hideWord: 'auto',
	gamer: false,
};

/** The room's lobby, holding the Impostor with `HELD` unless told otherwise. */
function lobby(selected: LobbySnapshot['selected'] = { id: IMPOSTOR, options: HELD }) {
	return {
		selected,
		contentLocale: 'es',
		contentLocales: ['es', 'en'],
		mayStart: false,
		members: [],
		bots: null,
	} satisfies LobbySnapshot;
}

const QUIZ = lobby({ id: 'quiz', options: {} });

describe('the Impostor’s options', () => {
	it('are as the room holds them', () => {
		expect(impostorOptionsOf(lobby({ id: IMPOSTOR, options: { ...HELD, rounds: 2 } }))).toEqual({
			...HELD,
			rounds: 2,
		});
	});

	it('follow each change the room sends', () => {
		const after = lobby({ id: IMPOSTOR, options: { ...HELD, category: 'animals' } });
		expect(impostorOptionsOf(lobby())?.category).toBe('mix');
		expect(impostorOptionsOf(after)?.category).toBe('animals');
	});

	it('are none while the room holds another game, or none', () => {
		expect(impostorOptionsOf(QUIZ)).toBeUndefined();
		expect(impostorOptionsOf(lobby(null))).toBeUndefined();
	});

	it('are none when they’re off the API’s shape', () => {
		expect(impostorOptionsOf(lobby({ id: IMPOSTOR, options: { category: 3 } }))).toBeUndefined();
	});
});

describe('whether the room holds a change already', () => {
	it('is so when it holds the Impostor with every option the change names', () => {
		expect(holdsImpostor(lobby(), { rounds: 0, category: 'mix' })).toBe(true);
		expect(holdsImpostor(lobby(), { rounds: 2 })).toBe(false);
		expect(holdsImpostor(lobby(), { rounds: 0, category: 'animals' })).toBe(false);
	});

	it('isn’t so while it holds another game, or none', () => {
		expect(holdsImpostor(QUIZ, { rounds: 0 })).toBe(false);
		expect(holdsImpostor(lobby(null), { rounds: 0 })).toBe(false);
	});
});

describe('a change to the Impostor’s options', () => {
	it('goes out whole, over what the room holds, since one left out takes its default', () => {
		const action = changeImpostor(lobby(), { category: 'animals' });
		expect(action?.type).toBe('room.select_game');
		expect(action?.payload).toEqual({
			gameId: IMPOSTOR,
			options: { ...HELD, category: 'animals' },
		});
	});

	it('picks the Impostor with only the change while the room holds another game, or none', () => {
		expect(changeImpostor(QUIZ, { rounds: 2 })?.payload).toEqual({
			gameId: IMPOSTOR,
			options: { rounds: 2 },
		});
		expect(changeImpostor(lobby(null), { rounds: 5 })?.payload).toEqual({
			gameId: IMPOSTOR,
			options: { rounds: 5 },
		});
	});

	it('never goes out with an option the room wouldn’t take', () => {
		expect(changeImpostor(lobby(), { voteSec: 5 })).toBeNull();
		expect(changeImpostor(lobby(), { category: 'volcanoes' })).toBeNull();
	});
});
