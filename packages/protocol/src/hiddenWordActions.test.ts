import { describe, expect, it } from 'vitest';
import { GAME_ERROR_CODES } from './games';
import {
	HIDDEN_WORD_ERROR_CODES,
	HIDDEN_WORD_POINTS,
	hiddenWordFinish,
	hiddenWordGuess,
	hiddenWordLetter,
	hiddenWordSetReady,
	hiddenWordVoteKey,
	type HiddenWordGuessErrorCode,
	type HiddenWordLetterErrorCode,
} from './hiddenWordActions';
import type { Action } from './roomActions';

/** The contract's example: "POLAR BEAR" in English, on turn 20 of word 2. */
const english = {
	round: 2,
	turn: 20,
	alphabet: 'abcdefghijklmnopqrstuvwxyz',
	board: [null, 'O', null, 'A', null, ' ', null, 'E', 'A', null],
};

/** "AÑO NUEVO" in Spanish, with its Ñ still hidden. */
const spanish = {
	round: 3,
	turn: 31,
	alphabet: 'abcdefghijklmnñopqrstuvwxyz',
	board: ['A', null, 'O', ' ', null, 'U', null, null, null],
};

/** The payload a built action sends, or null when none was built. */
const payloadOf = (action: Action<string> | null) => (action === null ? null : action.payload);

describe('hiddenWordLetter', () => {
	it('asks for one of the view’s letters, for its word and turn', () => {
		expect(hiddenWordLetter(english, 'p')).toEqual({
			type: 'game.letter',
			payload: { round: 2, turn: 20, letter: 'p' },
			errors: expect.any(Array) as unknown,
		});
		for (const letter of english.alphabet) {
			expect(payloadOf(hiddenWordLetter(english, letter)), letter).toEqual({
				round: 2,
				turn: 20,
				letter,
			});
		}
		expect(payloadOf(hiddenWordLetter(spanish, 'ñ'))).toEqual({ round: 3, turn: 31, letter: 'ñ' });
	});

	it('sends a letter as the server reads it: composed and lowercase', () => {
		expect(payloadOf(hiddenWordLetter(english, 'P'))).toEqual({ round: 2, turn: 20, letter: 'p' });
		expect(payloadOf(hiddenWordLetter(spanish, 'Ñ'))).toEqual({ round: 3, turn: 31, letter: 'ñ' });
		expect(payloadOf(hiddenWordLetter(spanish, 'ñ'))).toEqual({
			round: 3,
			turn: 31,
			letter: 'ñ',
		});
	});

	it('never asks for what isn’t one of the view’s letters', () => {
		const outside = ['ñ', 'Ñ', 'á', 'é', 'ü', '', ' ', '-', '1', 'ab', 'abc', '🎈'];
		for (const letter of outside) expect(hiddenWordLetter(english, letter), letter).toBeNull();
		for (const letter of ['á', 'Á', 'ç', 'nn']) {
			expect(hiddenWordLetter(spanish, letter), letter).toBeNull();
		}
	});
});

describe('hiddenWordGuess', () => {
	it('risks the word as the board with its hidden tiles filled in order', () => {
		expect(hiddenWordGuess(english, ['p', 'l', 'r', 'b', 'r'])).toEqual({
			type: 'game.guess',
			payload: { round: 2, turn: 20, text: 'POLAR BEAR' },
			errors: expect.any(Array) as unknown,
		});
		expect(payloadOf(hiddenWordGuess(spanish, ['ñ', 'n', 'e', 'v', 'o']))).toEqual({
			round: 3,
			turn: 31,
			text: 'AÑO NUEVO',
		});
	});

	it('takes typed letters as the server reads them', () => {
		expect(payloadOf(hiddenWordGuess(english, ['P', 'L', 'R', 'B', 'R']))).toEqual({
			round: 2,
			turn: 20,
			text: 'POLAR BEAR',
		});
		expect(payloadOf(hiddenWordGuess(spanish, ['ñ', 'N', 'E', 'V', 'O']))).toEqual({
			round: 3,
			turn: 31,
			text: 'AÑO NUEVO',
		});
	});

	it('keeps the board’s separators and its uncovered letters as shown', () => {
		const board = ['R', 'O', 'C', 'K', '-', "'", null, ' ', 'Á', null];
		const view = { ...spanish, board };
		expect(payloadOf(hiddenWordGuess(view, ['n', 'r']))).toEqual({
			round: 3,
			turn: 31,
			text: "ROCK-'N ÁR",
		});
	});

	it('never risks a word that doesn’t fill exactly the hidden tiles', () => {
		const wrong = [
			[],
			['p', 'l', 'r', 'b'],
			['p', 'l', 'r', 'b', 'r', 's'],
			['p', 'l', 'r', 'b', 'ñ'],
			['p', 'l', 'r', 'b', 'á'],
			['p', 'l', 'r', 'b', '1'],
			['p', 'l', 'r', 'b', ' '],
			['p', 'l', 'r', 'b', ''],
			['p', 'l', 'r', 'b', 'rr'],
		];
		for (const typed of wrong) {
			expect(hiddenWordGuess(english, typed), JSON.stringify(typed)).toBeNull();
		}
	});
});

describe('the Hidden Word’s actions', () => {
	/** Every action, with what it sends, for the English view's word and turn. */
	const ACTIONS: readonly [Action<string> | null, string, object][] = [
		[hiddenWordLetter(english, 't'), 'game.letter', { round: 2, turn: 20, letter: 't' }],
		[
			hiddenWordGuess(english, ['p', 'l', 'r', 'b', 'r']),
			'game.guess',
			{ round: 2, turn: 20, text: 'POLAR BEAR' },
		],
		[hiddenWordSetReady(2), 'game.set_ready', { round: 2 }],
		[hiddenWordFinish(2), 'game.finish', { round: 2 }],
	];

	it('each name their type and carry their word, and their turn where they take one', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action?.type).toBe(type);
			expect(action?.payload, type).toEqual(payload);
		}
	});

	it('may each be refused as from no seat, too late, or in the wrong phase', () => {
		for (const [action, type] of ACTIONS) {
			for (const code of HIDDEN_WORD_ERROR_CODES) expect(action?.errors, type).toContain(code);
		}
		for (const code of HIDDEN_WORD_ERROR_CODES) expect(GAME_ERROR_CODES).toContain(code);
	});

	it('list the codes each may be refused with besides', () => {
		const besides = (action: Action<string> | null) =>
			action?.errors.filter(
				(code) => !(HIDDEN_WORD_ERROR_CODES as readonly string[]).includes(code),
			);
		expect(besides(hiddenWordSetReady(1))).toEqual([]);
		expect(besides(hiddenWordFinish(1))).toEqual(['not_host']);
		expect(besides(hiddenWordLetter(english, 'z'))).toEqual([
			'not_your_turn',
			'bad_letter',
			'already_guessed',
		]);
		expect(besides(hiddenWordGuess(english, ['p', 'l', 'r', 'b', 'r']))).toEqual([
			'not_your_turn',
			'bad_guess',
			'blocked_word',
			'bad_length',
		]);
		const code: HiddenWordGuessErrorCode = 'bad_length';
		// @ts-expect-error: asking a letter never answers it.
		const other: HiddenWordLetterErrorCode = 'bad_length';
		expect(hiddenWordGuess(english, ['p', 'l', 'r', 'b', 'r'])?.errors).toContain(code);
		expect(hiddenWordLetter(english, 'z')?.errors).not.toContain(other);
	});

	it('score as the contract says: per tile a letter uncovers, and per tile still hidden for the word', () => {
		expect(HIDDEN_WORD_POINTS).toEqual({ letter: 1, guess: 2 });
	});
});

describe('hiddenWordVoteKey', () => {
	it('keeps the audience’s vote under the word and the turn of its seat’s, as the contract’s example', () => {
		expect(hiddenWordVoteKey(2, 21)).toBe('2:21');
		expect(hiddenWordVoteKey(10, 3)).toBe('10:3');
	});
});
