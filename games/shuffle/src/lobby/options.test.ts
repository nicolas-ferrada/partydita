import type { LobbySnapshot } from '@partydita/game-kit';
import {
	SHUFFLE_PRESET_MINUTES,
	SHUFFLE_PRESETS,
	SHUFFLE_RANGES,
	SHUFFLE_WHEEL,
	type ShuffleOptions,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	allGames,
	changeShuffle,
	chosenGames,
	FEWEST_GAMES,
	holdsShuffle,
	offeredOf,
	PACE_MINUTES,
	paceOf,
	setPace,
	SHUFFLE,
	shuffleOptionsOf,
	STAGE_CHOICES,
	stageChoices,
	withGame,
} from './options';

/** The Zapping's options as the room holds them, defaults filled in: the normal pace. */
const HELD: ShuffleOptions = { stages: 5, games: [], doubleLast: true };

/** The room's lobby, holding the Zapping with `HELD` unless told otherwise. */
function lobby(selected: LobbySnapshot['selected'] = { id: SHUFFLE, options: HELD }) {
	return {
		selected,
		contentLocale: 'es',
		contentLocales: ['es', 'en'],
		mayStart: false,
		members: [],
		bots: null,
	} satisfies LobbySnapshot;
}

const holding = (options: Partial<ShuffleOptions>) =>
	lobby({ id: SHUFFLE, options: { ...HELD, ...options } });

/** Every game of the wheel, as an app that has them all offers them. */
const ALL = [...SHUFFLE_WHEEL];

/** An app without 21 or Dilemma, as one built before they came. */
const SOME = ALL.filter((id) => id !== 'twenty_one' && id !== 'dilemma');

/** What the room is asked, of an action. */
const payloadOf = (action: { readonly payload?: unknown } | null) => action?.payload;

describe('the Zapping’s options', () => {
	it('are as the room holds them', () => {
		expect(shuffleOptionsOf(lobby())).toEqual(HELD);
	});

	it('are none while the room holds another game, or none, or off the API’s shape', () => {
		expect(shuffleOptionsOf(lobby({ id: 'impostor', options: {} }))).toBeUndefined();
		expect(shuffleOptionsOf(lobby(null))).toBeUndefined();
		expect(shuffleOptionsOf(holding({ stages: '5' as never }))).toBeUndefined();
		expect(shuffleOptionsOf(holding({ games: 'all' as never }))).toBeUndefined();
	});

	it('are held as changed only where every option names the same, a list by its order', () => {
		const games = ['quiz', 'rate'];
		expect(holdsShuffle(holding({ games }), { games: ['quiz', 'rate'] })).toBe(true);
		expect(holdsShuffle(holding({ games }), { games: ['rate', 'quiz'] })).toBe(false);
		expect(holdsShuffle(holding({ stages: 8 }), { stages: 8, doubleLast: true })).toBe(true);
		expect(holdsShuffle(lobby(null), { stages: 5 })).toBe(false);
	});

	it('go out whole, a change over the options the room holds', () => {
		expect(payloadOf(changeShuffle(holding({ stages: 8 }), { doubleLast: false }))).toEqual({
			gameId: SHUFFLE,
			options: { stages: 8, games: [], doubleLast: false },
		});
	});

	it('never go out of the range the server takes', () => {
		for (const stages of [1, 13, 4.5]) {
			expect(changeShuffle(lobby(), { stages }), String(stages)).toBeNull();
		}
		expect(changeShuffle(lobby(), { games: ['quiz'] })).toBeNull();
		expect(changeShuffle(lobby(), { games: ['quiz', 'quiz'] })).toBeNull();
	});
});

describe('what the advanced options offer', () => {
	it('is the production client’s rounds, within the API’s range', () => {
		expect(STAGE_CHOICES).toEqual([2, 5, 8, 10, 12]);
		for (const stages of STAGE_CHOICES) {
			expect(stages).toBeGreaterThanOrEqual(SHUFFLE_RANGES.stages.min);
			expect(stages).toBeLessThanOrEqual(SHUFFLE_RANGES.stages.max);
		}
	});

	it('keeps the rounds the room holds among them, in their place, where it’s another count', () => {
		expect(stageChoices(5)).toEqual(STAGE_CHOICES);
		// A public room opens on a short match, which no pace sets.
		expect(stageChoices(3)).toEqual([2, 3, 5, 8, 10, 12]);
		expect(stageChoices(11)).toEqual([2, 5, 8, 10, 11, 12]);
	});

	it('is the API’s fewest games in a list', () => {
		expect(FEWEST_GAMES).toBe(SHUFFLE_RANGES.games.min);
	});

	it('is the games of the wheel the app hands the lobby, in the wheel’s order', () => {
		const rounds = [...SOME].reverse().map((id) => ({ id }));
		expect(offeredOf(rounds)).toEqual(SOME);
		expect(offeredOf([...rounds, { id: 'shuffle' }, { id: 'awards' }])).toEqual(SOME);
		expect(offeredOf([])).toEqual([]);
	});
});

describe('the pace', () => {
	it('is about as long as the API’s presets say', () => {
		expect(PACE_MINUTES).toBe(SHUFFLE_PRESET_MINUTES);
	});

	it('sends every option it sets, all the games as none where the app has the whole wheel', () => {
		for (const pace of ['quick', 'normal', 'long'] as const) {
			expect(payloadOf(setPace(holding({ stages: 12 }), pace, ALL)), pace).toEqual({
				gameId: SHUFFLE,
				options: SHUFFLE_PRESETS[pace],
			});
		}
	});

	it('names the games the app has where it lacks one of the wheel’s', () => {
		expect(payloadOf(setPace(lobby(), 'quick', SOME))).toEqual({
			gameId: SHUFFLE,
			options: { ...SHUFFLE_PRESETS.quick, games: SOME },
		});
	});

	it('matches the room’s options, all its games however they’re named', () => {
		expect(paceOf(HELD, ALL)).toBe('normal');
		expect(paceOf({ ...HELD, ...SHUFFLE_PRESETS.quick }, ALL)).toBe('quick');
		expect(paceOf({ ...SHUFFLE_PRESETS.long, games: ALL }, ALL)).toBe('long');
		expect(paceOf({ ...SHUFFLE_PRESETS.long, games: SOME }, SOME)).toBe('long');
		expect(paceOf(HELD, SOME)).toBe('normal');
	});

	it('is "Custom" where an option matches no pace', () => {
		for (const change of [
			{ stages: 8 },
			{ doubleLast: false },
			{ games: ['quiz', 'rate'] },
			{ games: SOME },
		]) {
			expect(paceOf({ ...HELD, ...change }, ALL), JSON.stringify(change)).toBeNull();
		}
	});
});

describe('the games that can come up', () => {
	it('send all of them as none only while the app has every game of the wheel', () => {
		expect(allGames(ALL)).toEqual([]);
		expect(allGames(SOME)).toEqual(SOME);
		// Fewer than a list may name can only go as all of them.
		expect(allGames(['quiz'])).toEqual([]);
		expect(allGames([])).toEqual([]);
	});

	it('are all on where the room holds none, and those it lists otherwise', () => {
		expect(chosenGames([], ALL)).toEqual(ALL);
		expect(chosenGames([], SOME)).toEqual(SOME);
		expect(chosenGames(['rate', 'impostor', 'doubt'], ALL)).toEqual(['impostor', 'rate']);
	});

	it('send the list with one turned off, in the wheel’s order', () => {
		expect(withGame([], ALL, 'quiz', false)).toEqual(ALL.filter((id) => id !== 'quiz'));
		expect(withGame(['rate', 'quiz', 'impostor'], ALL, 'rate', false)).toEqual([
			'impostor',
			'quiz',
		]);
	});

	it('send the list with one turned on, and none once every one is on', () => {
		expect(withGame(['quiz', 'rate'], ALL, 'impostor', true)).toEqual(['impostor', 'rate', 'quiz']);
		const allButOne = ALL.filter((id) => id !== 'dilemma');
		expect(withGame(allButOne, ALL, 'dilemma', true)).toEqual([]);
	});

	it('send the list of the app’s games, never none, where it lacks one of the wheel’s', () => {
		const allButOne = SOME.filter((id) => id !== 'quiz');
		expect(withGame(allButOne, SOME, 'quiz', true)).toEqual(SOME);
		expect(withGame([], SOME, 'quiz', false)).toEqual(allButOne);
	});

	it('never send one game alone: the last two on can’t go', () => {
		expect(withGame(['quiz', 'rate'], ALL, 'quiz', false)).toBeNull();
		expect(withGame(['quiz', 'rate'], ALL, 'rate', false)).toBeNull();
		expect(withGame(['quiz', 'rate', 'dilemma'], ALL, 'quiz', false)).toEqual(['rate', 'dilemma']);
	});

	it('land on whatever the room holds by their turn, saying which rather than flipping', () => {
		expect(withGame(['quiz', 'rate', 'dilemma'], ALL, 'quiz', true)).toEqual([
			'rate',
			'dilemma',
			'quiz',
		]);
	});
});

describe('a public room’s short match, which it opens on', () => {
	// As the API's contract says a public room is born: three rounds of three games, the last double.
	const SHORT: ShuffleOptions = {
		stages: 3,
		games: ['quiz', 'tutti_frutti', 'impostor'],
		doubleLast: true,
	};

	it('reads whole, as a choice of its own: no pace, its rounds picked, its games on', () => {
		const held = shuffleOptionsOf(lobby({ id: SHUFFLE, options: SHORT }));
		expect(held).toEqual(SHORT);
		expect(paceOf(SHORT, ALL)).toBeNull();
		expect(stageChoices(SHORT.stages)).toContain(SHORT.stages);
		expect(chosenGames(SHORT.games, ALL)).toEqual(['impostor', 'tutti_frutti', 'quiz']);
	});

	it('still changes as any match does, a game on or off', () => {
		expect(withGame(SHORT.games, ALL, 'rate', true)).toEqual([
			'impostor',
			'tutti_frutti',
			'rate',
			'quiz',
		]);
		expect(withGame(SHORT.games, ALL, 'quiz', false)).toEqual(['impostor', 'tutti_frutti']);
	});
});
