import { TICK_UNDER_SECONDS } from '@partydita/game-kit';
import { readQuizGame, type QuizGame } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { CLOSES_AT, OPENS_AT, translatorOf, VIEWS } from './fixtures';
import { categoryOf, countdownOf, enterOf, isReading, titleOf } from './header';
import { en } from './texts/en';
import { es } from './texts/es';

const DEADLINE = CLOSES_AT + 500;

const gameOf = (phase: string, extra: object = {}): QuizGame => {
	const read = readQuizGame({
		phase,
		view: { ...(VIEWS as Record<string, object>)[phase], ...extra },
	});
	if (read === null) throw new Error(phase);
	return read;
};

describe('titleOf', () => {
	it('says the question’s number, from 1, of how many, in the question and its reveal', () => {
		const t = translatorOf(en);
		expect(titleOf(t, gameOf('question'))).toBe('Question 4/10');
		expect(titleOf(t, gameOf('reveal', { index: 9 }))).toBe('Question 10/10');
		expect(titleOf(translatorOf(es), gameOf('question', { index: 0 }))).toBe('Pregunta 1/10');
	});

	it('says the game is over on the podium, in each language', () => {
		expect(titleOf(translatorOf(en), gameOf('game_over'))).toBe('Game over');
		expect(titleOf(translatorOf(es), gameOf('game_over'))).toBe('Fin de la partida');
	});
});

describe('categoryOf', () => {
	it('is the question’s, in the question and its reveal, in the room’s content language', () => {
		for (const phase of ['question', 'reveal']) {
			expect(categoryOf(gameOf(phase)), phase).toEqual({ cat: 'geography', name: 'Geography' });
		}
	});

	it('is none on the podium', () => {
		expect(categoryOf(gameOf('game_over'))).toBeNull();
	});
});

describe('isReading', () => {
	it('is so until the options open, on the server’s clock', () => {
		const { view } = gameOf('question');
		expect(isReading(view, OPENS_AT - 1)).toBe(true);
		expect(isReading(view, OPENS_AT)).toBe(false);
		expect(isReading(view, OPENS_AT + 1)).toBe(false);
	});

	it('is so before the server’s clock is known', () => {
		expect(isReading(gameOf('question').view, null)).toBe(true);
	});
});

describe('countdownOf', () => {
	it('counts to when the options open while the question is read, never urgent', () => {
		expect(countdownOf(gameOf('question'), DEADLINE, OPENS_AT - 3_000)).toEqual({
			deadline: OPENS_AT,
			urgentUnder: 0,
		});
	});

	it('counts to when answering closes once they open, urgent in its last seconds', () => {
		for (const now of [OPENS_AT, OPENS_AT + 10_000, CLOSES_AT + 200]) {
			expect(countdownOf(gameOf('question'), DEADLINE, now), String(now)).toEqual({
				deadline: CLOSES_AT,
				urgentUnder: TICK_UNDER_SECONDS,
			});
		}
	});

	it('follows the server’s clock as it’s corrected across the opening, back and forth', () => {
		const game = gameOf('question');
		expect(countdownOf(game, DEADLINE, OPENS_AT + 100).deadline).toBe(CLOSES_AT);
		expect(countdownOf(game, DEADLINE, OPENS_AT - 100).deadline).toBe(OPENS_AT);
	});

	it('counts the reveal and the podium to the phase’s deadline, never urgent', () => {
		for (const phase of ['reveal', 'game_over']) {
			expect(countdownOf(gameOf(phase), 60_000, CLOSES_AT + 1_000), phase).toEqual({
				deadline: 60_000,
				urgentUnder: 0,
			});
			expect(countdownOf(gameOf(phase), null, CLOSES_AT + 1_000).deadline, phase).toBeNull();
		}
	});
});

describe('enterOf', () => {
	it('comes in again as the phase or the question changes, and not as the options open', () => {
		expect(enterOf(gameOf('question'))).toBe('question:3');
		expect(enterOf(gameOf('reveal'))).toBe('reveal:3');
		expect(enterOf(gameOf('question', { index: 4 }))).toBe('question:4');
		expect(enterOf(gameOf('game_over'))).toBe('game_over:9');
	});
});
