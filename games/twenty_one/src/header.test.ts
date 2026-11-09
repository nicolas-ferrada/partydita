import { TICK_UNDER_SECONDS } from '@partydita/game-kit';
import { readTwentyOneGame, type TwentyOneGame, type TwentyOnePhase } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { DEADLINE, PLAY_ENDS_AT, translatorOf, VIEWS } from './fixtures';
import { countdownOf, enterOf, needsHeight, titleOf } from './header';
import { en } from './texts/en';
import { es } from './texts/es';

const gameOf = (phase: TwentyOnePhase, change: object = {}): TwentyOneGame => {
	const game = readTwentyOneGame({ phase, view: { ...VIEWS[phase], ...change } });
	if (game === null) throw new Error(phase);
	return game;
};

describe('the title', () => {
	it('names the hand by its number, of the game’s, as it’s played and settled', () => {
		for (const phase of ['play', 'result'] as const) {
			expect(titleOf(translatorOf(en), gameOf(phase)), phase).toBe('Hand 3/10');
			expect(titleOf(translatorOf(es), gameOf(phase)), phase).toBe('Mano 3/10');
		}
	});

	it('says the game is over on the podium', () => {
		expect(titleOf(translatorOf(en), gameOf('game_over'))).toBe('Game over');
		expect(titleOf(translatorOf(es), gameOf('game_over'))).toBe('Fin de la partida');
	});
});

describe('the timer', () => {
	it('counts the hand down to its own clock while it’s played', () => {
		expect(countdownOf(gameOf('play'), DEADLINE).deadline).toBe(PLAY_ENDS_AT);
		expect(countdownOf(gameOf('play'), null).deadline).toBe(PLAY_ENDS_AT);
	});

	it('counts the result and the podium down to the phase’s deadline', () => {
		for (const phase of ['result', 'game_over'] as const) {
			expect(countdownOf(gameOf(phase), DEADLINE).deadline, phase).toBe(DEADLINE);
			expect(countdownOf(gameOf(phase), null).deadline, phase).toBeNull();
		}
	});

	it('turns urgent under 5 seconds in every phase, as the production client’s', () => {
		for (const phase of ['play', 'result', 'game_over'] as const) {
			expect(countdownOf(gameOf(phase), DEADLINE).urgentUnder, phase).toBe(TICK_UNDER_SECONDS);
		}
		expect(TICK_UNDER_SECONDS).toBe(5);
	});
});

describe('what the phase comes in again on', () => {
	it('is each hand, which its result doesn’t change', () => {
		expect(enterOf(gameOf('play'))).toBe('hand:3');
		expect(enterOf(gameOf('result'))).toBe('hand:3');
		expect(enterOf(gameOf('play', { hand: 4 }))).toBe('hand:4');
	});

	it('is a new hand dealt straight to its result too', () => {
		expect(enterOf(gameOf('result', { hand: 4 }))).toBe('hand:4');
	});

	it('is the podium, whatever hand it ended on', () => {
		expect(enterOf(gameOf('game_over'))).toBe('game_over');
		expect(enterOf(gameOf('game_over', { hand: 4 }))).toBe('game_over');
	});
});

describe('the screen’s height', () => {
	it('is needed from the first hand, through every hand and its result', () => {
		expect(needsHeight(gameOf('play', { hand: 1 }))).toBe(true);
		expect(needsHeight(gameOf('play'))).toBe(true);
		expect(needsHeight(gameOf('result'))).toBe(true);
	});

	it('is let go on the podium, and while there’s nothing to draw', () => {
		expect(needsHeight(gameOf('game_over'))).toBe(false);
		expect(needsHeight(null)).toBe(false);
	});

	it('is one ask from the first hand to the podium, as the game goes', () => {
		const games = [
			gameOf('play', { hand: 1 }),
			gameOf('result', { hand: 1 }),
			gameOf('play', { hand: 2 }),
			gameOf('result', { hand: 2 }),
			// A hand dealt straight to its result.
			gameOf('result', { hand: 3 }),
			gameOf('play', { hand: 4 }),
			gameOf('result', { hand: 4 }),
			gameOf('game_over'),
		];
		const needs = games.map(needsHeight);
		// The screen asks as the height turns needed, and lets go as it no longer is.
		const asks = needs.filter((now, at) => now && !(needs[at - 1] ?? false)).length;
		const letGo = needs.filter((now, at) => !now && (needs[at - 1] ?? false)).length;
		expect({ asks, letGo }).toEqual({ asks: 1, letGo: 1 });
	});
});
