// What a seated player asks of the running Impostor: each action with the round it's for, and the
// turn where it takes one, so that a late tap never lands on the next; and the codes each may be
// refused with.
import type { Action } from './roomActions';

/**
 * When a clue's draft goes out (`impostorDraftClue`): `pauseMs` after the player stops typing, and
 * on every change in the turn's last `finalMs`. A draft may not survive a reconnection: send it
 * again on coming back during one's own turn.
 */
export const IMPOSTOR_CLUE_DRAFT = { pauseMs: 800, finalMs: 1_500 } as const;

/** A clue is at most this many words, a game rule the clue's field says: more is `clue_too_long`. */
export const IMPOSTOR_CLUE_WORDS = 3;

/**
 * A clue's longest length, in characters once its spaces are collapsed and trimmed: more is
 * `clue_too_long`, so the clue's field holds no more. A draft takes longer ones.
 */
export const IMPOSTOR_CLUE_MAX = 32;

/**
 * Codes any of the Impostor's actions may be refused with, besides any action's
 * (`ACTION_ERROR_CODES`):
 * - `not_in_game`: the player has no seat in this game.
 * - `stale`: for a round or turn that is over. Too late: ignore it.
 * - `wrong_phase`: not in this phase.
 */
export const IMPOSTOR_ERROR_CODES = ['not_in_game', 'stale', 'wrong_phase'] as const;

export type ImpostorErrorCode = (typeof IMPOSTOR_ERROR_CODES)[number];

/**
 * `not_host`: only the host may, and in a public room (`RoomView.public`), which has none, any
 * player seated in the game, but a bot: moving on from what's already over.
 */
export const IMPOSTOR_HOST_ERROR_CODES = [...IMPOSTOR_ERROR_CODES, 'not_host'] as const;

export type ImpostorHostErrorCode = (typeof IMPOSTOR_HOST_ERROR_CODES)[number];

/**
 * `public_room`: cutting someone else short is the host's alone, so in a public room, which has no
 * host, nobody may: the phase goes on to its deadline.
 */
export const IMPOSTOR_CUT_SHORT_ERROR_CODES = [
	...IMPOSTOR_HOST_ERROR_CODES,
	'public_room',
] as const;

export type ImpostorCutShortErrorCode = (typeof IMPOSTOR_CUT_SHORT_ERROR_CODES)[number];

/**
 * - `not_your_turn`: it isn't the player's turn.
 * - `clue_empty`: nothing left once trimmed, or once without accents, punctuation and emoji.
 * - `clue_too_long`: too many characters, or more words than `IMPOSTOR_CLUE_WORDS`.
 * - `blocked_word`: a word on the moderation list, a stricter one while someone streams.
 * - `clue_repeated`: the same as an earlier clue this round, by anyone.
 * - `clue_contains_word`: a civilian's clue holds the secret word. The impostor never gets it.
 */
export const IMPOSTOR_CLUE_ERROR_CODES = [
	...IMPOSTOR_ERROR_CODES,
	'not_your_turn',
	'clue_empty',
	'clue_too_long',
	'blocked_word',
	'clue_repeated',
	'clue_contains_word',
] as const;

export type ImpostorClueErrorCode = (typeof IMPOSTOR_CLUE_ERROR_CODES)[number];

/**
 * - `not_your_turn`: it isn't the player's turn.
 * - `clue_too_long`: too long even for a draft.
 */
export const IMPOSTOR_DRAFT_ERROR_CODES = [
	...IMPOSTOR_ERROR_CODES,
	'not_your_turn',
	'clue_too_long',
] as const;

export type ImpostorDraftErrorCode = (typeof IMPOSTOR_DRAFT_ERROR_CODES)[number];

/**
 * - `self_target`: the player themselves.
 * - `invalid_target`: not a seated player.
 * - `rate_limited`: a new mark too soon after the last.
 */
export const IMPOSTOR_SUSPECT_ERROR_CODES = [
	...IMPOSTOR_ERROR_CODES,
	'self_target',
	'invalid_target',
	'rate_limited',
] as const;

export type ImpostorSuspectErrorCode = (typeof IMPOSTOR_SUSPECT_ERROR_CODES)[number];

/**
 * - `self_vote`: the player themselves.
 * - `invalid_target`: not a seated player, or in a runoff, not one of its candidates.
 */
export const IMPOSTOR_VOTE_ERROR_CODES = [
	...IMPOSTOR_ERROR_CODES,
	'self_vote',
	'invalid_target',
] as const;

export type ImpostorVoteErrorCode = (typeof IMPOSTOR_VOTE_ERROR_CODES)[number];

/**
 * - `not_impostor`: only the caught impostor picks.
 * - `invalid_option`: not an index into the guess's options.
 * - `no_attempts`: no attempts left.
 * - `already_tried`: picked already.
 */
export const IMPOSTOR_GUESS_ERROR_CODES = [
	...IMPOSTOR_ERROR_CODES,
	'not_impostor',
	'invalid_option',
	'no_attempts',
	'already_tried',
] as const;

export type ImpostorGuessErrorCode = (typeof IMPOSTOR_GUESS_ERROR_CODES)[number];

/** "I saw my role", in `role_reveal`. Saying it again is harmless. */
export function impostorAckRole(round: number): Action<ImpostorErrorCode> {
	return { type: 'game.ack_role', payload: { round }, errors: IMPOSTOR_ERROR_CODES };
}

/** The player's clue for their turn, in `clues`, which moves on to the next turn. */
export function impostorSubmitClue(
	round: number,
	turn: number,
	text: string,
): Action<ImpostorClueErrorCode> {
	return {
		type: 'game.submit_clue',
		payload: { round, turn, text },
		errors: IMPOSTOR_CLUE_ERROR_CODES,
	};
}

/**
 * What the player is typing for their turn, in `clues` (`IMPOSTOR_CLUE_DRAFT`). When the turn's
 * time runs out, the last draft becomes the clue if it passes a clue's checks. An empty one clears
 * it. A draft shows in no view, not even the player's own.
 */
export function impostorDraftClue(
	round: number,
	turn: number,
	text: string,
): Action<ImpostorDraftErrorCode> {
	return {
		type: 'game.draft_clue',
		payload: { round, turn, text },
		errors: IMPOSTOR_DRAFT_ERROR_CODES,
	};
}

/** The host ends the current turn with no clue, in `clues`. Never in a public room. */
export function impostorSkipTurn(round: number, turn: number): Action<ImpostorCutShortErrorCode> {
	return {
		type: 'game.skip_turn',
		payload: { round, turn },
		errors: IMPOSTOR_CUT_SHORT_ERROR_CODES,
	};
}

/**
 * Points at a suspect for everyone to see, in `discussion`, or takes the mark back with null. Send
 * it on a tap, never continuously.
 */
export function impostorMarkSuspect(
	round: number,
	target: string | null,
): Action<ImpostorSuspectErrorCode> {
	return {
		type: 'game.mark_suspect',
		payload: { round, target },
		errors: IMPOSTOR_SUSPECT_ERROR_CODES,
	};
}

/** "Ready to vote", in `discussion`. Saying it again is harmless. */
export function impostorReadyToVote(round: number): Action<ImpostorErrorCode> {
	return { type: 'game.ready_to_vote', payload: { round }, errors: IMPOSTOR_ERROR_CODES };
}

/** The host opens the vote now, in `discussion`. Never in a public room. */
export function impostorStartVote(round: number): Action<ImpostorCutShortErrorCode> {
	return { type: 'game.start_vote', payload: { round }, errors: IMPOSTOR_CUT_SHORT_ERROR_CODES };
}

/**
 * A secret vote for who the impostor is, in `vote`. The impostor votes too, and a vote may change
 * until the phase closes.
 */
export function impostorCastVote(round: number, target: string): Action<ImpostorVoteErrorCode> {
	return { type: 'game.cast_vote', payload: { round, target }, errors: IMPOSTOR_VOTE_ERROR_CODES };
}

/**
 * The key the room keeps the audience's vote on a ballot under (`AudienceVote`), the vote its seat
 * casts with `impostorCastVote`: `v<round>`, and a runoff's `v<round>r`. Its count is by the place
 * of whom it named among those the ballot offered: a runoff's candidates, else the seated players.
 */
export function impostorBallotKey(round: number, runoff: boolean): string {
	return `v${round}${runoff ? 'r' : ''}`;
}

/**
 * The key the room keeps the audience's guess of the word under (`AudienceVote`), the guess its
 * seat makes with `impostorGuessWord`: `g<round>`. Its count is by the option's index.
 */
export function impostorGuessKey(round: number): string {
	return `g${round}`;
}

/** The caught impostor's pick, in `impostor_guess`: an index into the guess's options. */
export function impostorGuessWord(round: number, option: number): Action<ImpostorGuessErrorCode> {
	return {
		type: 'game.guess_word',
		payload: { round, option },
		errors: IMPOSTOR_GUESS_ERROR_CODES,
	};
}

/**
 * The host, or in a public room anyone seated in the game, starts the next round now, or the podium
 * after the last, in `round_result`.
 */
export function impostorNextRound(round: number): Action<ImpostorHostErrorCode> {
	return { type: 'game.next_round', payload: { round }, errors: IMPOSTOR_HOST_ERROR_CODES };
}

/**
 * The host, or in a public room anyone seated in the game, leaves the podium now, in `game_over`,
 * and the room goes back to the lobby.
 */
export function impostorFinish(round: number): Action<ImpostorHostErrorCode> {
	return { type: 'game.finish', payload: { round }, errors: IMPOSTOR_HOST_ERROR_CODES };
}
