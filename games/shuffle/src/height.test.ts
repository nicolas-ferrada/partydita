// When the Zapping asks for the screen's height: from the first spin to its podium, as one ask
// through every round, its standings and a skip, let go on the podium.
import { describe, expect, it } from 'vitest';
import { snapshotOf, VIEWS, type FixturePhase } from './fixtures';
import { needsHeight } from './height';
import { screenOf } from './screen';

/** The match as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: FixturePhase, change: object = {}, roomPhase?: string) =>
	screenOf(
		snapshotOf(phase, {
			view: { ...VIEWS[phase], ...change },
			...(roomPhase === undefined ? {} : { roomPhase }),
		}),
	).game;

/** A round of `game` in its own `phase`, in the match's round `stage`. */
const roundOf = (game: string, phase: string, stage: number) =>
	gameIn(
		'round',
		{ stage, current: { game, phase, deadline: null, view: {} } },
		`${game}:${phase}`,
	);

describe('needsHeight', () => {
	it('needs it as the wheel spins, through a round of any game, and at the standings', () => {
		expect(needsHeight(gameIn('spin'))).toBe(true);
		expect(needsHeight(gameIn('round'))).toBe(true);
		// The Impostor's own screen asks for none, and the match still holds it.
		expect(needsHeight(roundOf('impostor', 'discussion', 2))).toBe(true);
		// Nor does a round of a game this version doesn't have, whose card shows in its place.
		expect(needsHeight(roundOf('a_newer_game', 'auction', 2))).toBe(true);
		expect(needsHeight(gameIn('standings'))).toBe(true);
	});

	it('needs it no more on the podium, nor while there’s nothing to draw', () => {
		expect(needsHeight(gameIn('game_over'))).toBe(false);
		expect(needsHeight(gameIn('spin', {}, 'a_newer_phase'))).toBe(false);
		expect(needsHeight(null)).toBe(false);
	});

	it('is one ask from the first spin to the podium, a skip and a double last round included', () => {
		const games = [
			gameIn('spin', { stage: 1 }),
			roundOf('impostor', 'clues', 1),
			roundOf('impostor', 'discussion', 1),
			roundOf('impostor', 'vote', 1),
			gameIn('standings', { stage: 1 }),
			gameIn('spin', { stage: 2, next: 'rate' }),
			roundOf('rate', 'writing', 2),
			// The host skips it: the wheel spins again for the same round.
			gameIn('spin', { stage: 2, next: 'quiz', skippedNow: 'rate' }),
			roundOf('quiz', 'question', 2),
			roundOf('quiz', 'reveal', 2),
			gameIn('standings', { stage: 2 }),
			// The last round, which counts double, goes straight to the podium.
			gameIn('spin', { stage: 3, next: 'twenty_one', double: true }),
			roundOf('twenty_one', 'play', 3),
			roundOf('twenty_one', 'result', 3),
			gameIn('game_over'),
		];
		const needs = games.map(needsHeight);
		// The screen asks as the height turns needed, and lets go as it no longer is.
		const asks = needs.filter((now, at) => now && !(needs[at - 1] ?? false)).length;
		const letGo = needs.filter((now, at) => !now && (needs[at - 1] ?? false)).length;
		expect({ asks, letGo }).toEqual({ asks: 1, letGo: 1 });
		expect(needs.at(-1)).toBe(false);
	});

	it('asks for nothing on a first screen at the podium', () => {
		expect(needsHeight(gameIn('game_over'))).toBe(false);
	});
});
