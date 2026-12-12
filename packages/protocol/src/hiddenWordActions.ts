// What a seated player asks of the running Hidden Word: each action with the word it's for, and the
// turn where it takes one, so that a late tap never lands on the next; the codes each may be refused
// with; and the key the room keeps the audience's vote on its seat's letter under.
import type { HiddenWordView } from './hiddenWordView';
import type { Action } from './roomActions';

/** What a move scores, a game rule the screen says. A mistake scores nothing. */
export const HIDDEN_WORD_POINTS = {
	/** Per tile a letter in the word uncovers. */
	letter: 1,
	/** Per tile still hidden when the word is risked and right. */
	guess: 2,
} as const;

/**
 * Codes any of Hidden Word's actions may be refused with, besides any action's
 * (`ACTION_ERROR_CODES`):
 * - `not_in_game`: the player has no seat in this game.
 * - `stale`: for a word or turn that is over. Too late: ignore it.
 * - `wrong_phase`: not in this phase.
 */
export const HIDDEN_WORD_ERROR_CODES = ['not_in_game', 'stale', 'wrong_phase'] as const;

export type HiddenWordErrorCode = (typeof HIDDEN_WORD_ERROR_CODES)[number];

/**
 * `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 * player seated in the game, but a bot.
 */
export const HIDDEN_WORD_HOST_ERROR_CODES = [...HIDDEN_WORD_ERROR_CODES, 'not_host'] as const;

export type HiddenWordHostErrorCode = (typeof HIDDEN_WORD_HOST_ERROR_CODES)[number];

/**
 * - `not_your_turn`: it isn't the player's turn.
 * - `bad_letter`: not exactly one letter of the view's alphabet.
 * - `already_guessed`: asked for already in this word, by anyone.
 */
export const HIDDEN_WORD_LETTER_ERROR_CODES = [
	...HIDDEN_WORD_ERROR_CODES,
	'not_your_turn',
	'bad_letter',
	'already_guessed',
] as const;

export type HiddenWordLetterErrorCode = (typeof HIDDEN_WORD_LETTER_ERROR_CODES)[number];

/**
 * - `not_your_turn`: it isn't the player's turn.
 * - `bad_guess`: too long, or no letters, once cleaned up.
 * - `blocked_word`: a word on the moderation list, a stricter one while someone streams. Not a
 *   mistake: the turn goes on.
 * - `bad_length`: its letters don't number the word's tiles. Not a mistake: the turn goes on.
 */
export const HIDDEN_WORD_GUESS_ERROR_CODES = [
	...HIDDEN_WORD_ERROR_CODES,
	'not_your_turn',
	'bad_guess',
	'blocked_word',
	'bad_length',
] as const;

export type HiddenWordGuessErrorCode = (typeof HIDDEN_WORD_GUESS_ERROR_CODES)[number];

/**
 * The letter of the alphabet typed, read as the server reads one, composed and lowercase, or null
 * when it isn't one.
 */
function letterOf(alphabet: string, typed: string): string | null {
	const letter = typed.normalize('NFC').toLowerCase();
	return [...alphabet].includes(letter) ? letter : null;
}

/**
 * Asks for a letter on the player's turn, in `turn`, for the view's word and turn. Null when it
 * isn't one of the view's `alphabet`, which the server would refuse: an accented letter isn't one,
 * since a plain one uncovers it.
 */
export function hiddenWordLetter(
	view: Pick<HiddenWordView, 'round' | 'turn' | 'alphabet'>,
	typed: string,
): Action<HiddenWordLetterErrorCode> | null {
	const letter = letterOf(view.alphabet, typed);
	if (letter === null) return null;
	return {
		type: 'game.letter',
		payload: { round: view.round, turn: view.turn, letter },
		errors: HIDDEN_WORD_LETTER_ERROR_CODES,
	};
}

/**
 * Risks the whole word on the player's turn, in `turn`, for the view's word and turn: the board,
 * separators and uncovered letters as shown, with its hidden tiles filled in order by the typed
 * letters, uppercase. So its letters always number the word's tiles. Null unless the typed letters
 * are exactly as many as the hidden tiles, each one of the view's `alphabet`.
 */
export function hiddenWordGuess(
	view: Pick<HiddenWordView, 'round' | 'turn' | 'alphabet' | 'board'>,
	typed: readonly string[],
): Action<HiddenWordGuessErrorCode> | null {
	const hidden = view.board.filter((cell) => cell === null).length;
	if (typed.length !== hidden) return null;
	const letters = typed.map((letter) => letterOf(view.alphabet, letter));
	if (letters.includes(null)) return null;
	let next = 0;
	const text = view.board.map((cell) => cell ?? (letters[next++] as string).toUpperCase()).join('');
	return {
		type: 'game.guess',
		payload: { round: view.round, turn: view.turn, text },
		errors: HIDDEN_WORD_GUESS_ERROR_CODES,
	};
}

/** "Ready" for the next word, in `word_result`. Saying it again is harmless. */
export function hiddenWordSetReady(round: number): Action<HiddenWordErrorCode> {
	return { type: 'game.set_ready', payload: { round }, errors: HIDDEN_WORD_ERROR_CODES };
}

/**
 * The host, or in a public room anyone seated in the game, leaves the podium now, in `game_over`,
 * and the room goes back to the lobby.
 */
export function hiddenWordFinish(round: number): Action<HiddenWordHostErrorCode> {
	return { type: 'game.finish', payload: { round }, errors: HIDDEN_WORD_HOST_ERROR_CODES };
}

/**
 * The key the room keeps the audience's vote on its seat's letter under (`AudienceVote`), the letter
 * a member votes with `hiddenWordLetter` on the seat's turn: `<round>:<turn>`, the view's word and
 * turn on that turn. Its count is by the letter's place in the view's `alphabet`.
 */
export function hiddenWordVoteKey(round: number, turn: number): string {
	return `${round}:${turn}`;
}
