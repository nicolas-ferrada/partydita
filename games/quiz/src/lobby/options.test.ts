import type { LobbySnapshot } from '@partydita/game-kit';
import { QUIZ_CATEGORIES, QUIZ_PRESETS, type QuizOptions } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	changeQuiz,
	chosenCategories,
	holdsQuiz,
	keepsCategory,
	paceOf,
	QUIZ,
	quizOptionsOf,
	setPace,
	withCategory,
} from './options';

/** Trivia's options as the room holds them, defaults filled in: the normal pace. */
const HELD: QuizOptions = {
	questions: 10,
	categories: [],
	answerSec: 20,
	speed: true,
	doubleLast: true,
};

/** The room's lobby, holding Trivia with `HELD` unless told otherwise. */
function lobby(selected: LobbySnapshot['selected'] = { id: QUIZ, options: HELD }) {
	return {
		selected,
		contentLocale: 'es',
		contentLocales: ['es', 'en'],
		mayStart: false,
		members: [],
		bots: null,
	} satisfies LobbySnapshot;
}

const holding = (options: Partial<QuizOptions>) =>
	lobby({ id: QUIZ, options: { ...HELD, ...options } });

const IMPOSTOR = lobby({ id: 'impostor', options: {} });

/** Every category but `left`, in the bank's order. */
const allBut = (...left: string[]) => QUIZ_CATEGORIES.filter((id) => !left.includes(id));

describe('Trivia’s options', () => {
	it('are as the room holds them', () => {
		expect(quizOptionsOf(lobby())).toEqual(HELD);
	});

	it('are none while the room holds another game, or none', () => {
		expect(quizOptionsOf(IMPOSTOR)).toBeUndefined();
		expect(quizOptionsOf(lobby(null))).toBeUndefined();
	});

	it('are none when they’re off the API’s shape', () => {
		expect(quizOptionsOf(lobby({ id: QUIZ, options: { ...HELD, questions: '10' } }))).toBe(
			undefined,
		);
	});
});

describe('whether the room holds a change already', () => {
	it('is so when it holds Trivia with every option the change names', () => {
		expect(holdsQuiz(lobby(), { questions: 10, speed: true })).toBe(true);
		expect(holdsQuiz(lobby(), { questions: 5 })).toBe(false);
	});

	it('compares the categories by their ids and their order', () => {
		const two = holding({ categories: ['geography', 'history'] });
		expect(holdsQuiz(two, { categories: ['geography', 'history'] })).toBe(true);
		expect(holdsQuiz(two, { categories: ['history', 'geography'] })).toBe(false);
		expect(holdsQuiz(two, { categories: ['geography'] })).toBe(false);
		expect(holdsQuiz(lobby(), { categories: [] })).toBe(true);
	});

	it('isn’t so while it holds another game, or none', () => {
		expect(holdsQuiz(IMPOSTOR, { questions: 10 })).toBe(false);
		expect(holdsQuiz(lobby(null), { questions: 10 })).toBe(false);
	});
});

describe('a change of options', () => {
	it('goes out whole, with the change over what the room holds', () => {
		const held = holding({ categories: ['science'], doubleLast: false });
		expect(changeQuiz(held, { answerSec: 30 })?.payload).toEqual({
			gameId: QUIZ,
			options: { ...HELD, categories: ['science'], doubleLast: false, answerSec: 30 },
		});
	});

	it('picks Trivia with the change alone while the room holds another game', () => {
		expect(changeQuiz(IMPOSTOR, { questions: 15 })?.payload).toEqual({
			gameId: QUIZ,
			options: { questions: 15 },
		});
	});

	it('goes nowhere when it’s out of the range the server takes', () => {
		expect(changeQuiz(lobby(), { questions: 21 })).toBeNull();
		expect(changeQuiz(lobby(), { answerSec: 25 })).toBeNull();
		expect(changeQuiz(lobby(), { categories: ['cooking'] })).toBeNull();
	});
});

describe('a pace', () => {
	it('sends every option, its categories, scoring and double included', () => {
		for (const pace of ['quick', 'normal', 'long'] as const) {
			const custom = holding({
				questions: 1,
				categories: ['latam'],
				answerSec: 10,
				speed: false,
				doubleLast: false,
			});
			expect(setPace(custom, pace)?.payload, pace).toEqual({
				gameId: QUIZ,
				options: QUIZ_PRESETS[pace],
			});
		}
	});

	it('picks Trivia at that pace while the room holds another game', () => {
		expect(setPace(IMPOSTOR, 'quick')?.payload).toEqual({
			gameId: QUIZ,
			options: QUIZ_PRESETS.quick,
		});
	});

	it('is the one every option of which the room holds', () => {
		expect(paceOf(HELD)).toBe('normal');
		expect(paceOf({ ...HELD, questions: 5, answerSec: 15 })).toBe('quick');
		expect(paceOf({ ...HELD, questions: 20 })).toBe('long');
	});

	it('is none, "Custom", when the room’s options match none', () => {
		expect(paceOf({ ...HELD, questions: 15 })).toBeNull();
		expect(paceOf({ ...HELD, questions: 5 })).toBeNull();
		expect(paceOf({ ...HELD, answerSec: 30 })).toBeNull();
		expect(paceOf({ ...HELD, categories: ['history'] })).toBeNull();
		expect(paceOf({ ...HELD, speed: false })).toBeNull();
		expect(paceOf({ ...HELD, doubleLast: false })).toBeNull();
	});
});

describe('the categories', () => {
	it('are all on while the room holds none, which means all of them', () => {
		expect(chosenCategories([])).toEqual(QUIZ_CATEGORIES);
	});

	it('are those the room holds, in the bank’s order, and none it doesn’t know', () => {
		expect(chosenCategories(['latam', 'geography', 'cooking'])).toEqual(['geography', 'latam']);
	});

	it('turn one off from all of them, the rest sent in the bank’s order', () => {
		expect(withCategory([], 'history', false)).toEqual(allBut('history'));
	});

	it('turn one on in the bank’s order, whatever order the room holds them in', () => {
		expect(withCategory(['latam', 'geography'], 'science', true)).toEqual([
			'geography',
			'science',
			'latam',
		]);
	});

	it('send "all", none listed, once every one is on', () => {
		expect(withCategory(allBut('curiosities'), 'curiosities', true)).toEqual([]);
		expect(withCategory(allBut('geography'), 'geography', true)).toEqual([]);
	});

	it('land as the press says on whatever the room holds by its turn', () => {
		// Turned off on a screen that showed it on, while another press took it off first.
		expect(withCategory(['science', 'latam'], 'history', false)).toEqual(['science', 'latam']);
		expect(withCategory([], 'history', true)).toEqual([]);
	});

	it('never turn the last one off', () => {
		expect(withCategory(['history'], 'history', false)).toEqual(['history']);
		expect(keepsCategory(['history'], 'history')).toBe(true);
		expect(keepsCategory(['history'], 'science')).toBe(false);
		expect(keepsCategory(['history', 'science'], 'history')).toBe(false);
		expect(keepsCategory([], 'history')).toBe(false);
	});

	it('leave out an id the room holds that this app doesn’t know', () => {
		expect(withCategory(['cooking', 'history'], 'science', true)).toEqual(['history', 'science']);
	});
});
