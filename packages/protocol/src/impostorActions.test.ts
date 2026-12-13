import { describe, expect, it } from 'vitest';
import { GAME_ERROR_CODES } from './games';
import {
	IMPOSTOR_ERROR_CODES,
	impostorAckRole,
	impostorBallotKey,
	impostorCastVote,
	impostorDraftClue,
	impostorFinish,
	impostorGuessKey,
	impostorGuessWord,
	impostorMarkSuspect,
	impostorNextRound,
	impostorReadyToVote,
	impostorSkipTurn,
	impostorStartVote,
	impostorSubmitClue,
	type ImpostorClueErrorCode,
	type ImpostorVoteErrorCode,
} from './impostorActions';
import type { Action } from './roomActions';

const caro = 'p-caro';

/** Every action, with what it sends, for round 2 and, where it takes one, turn 5. */
const ACTIONS: readonly [Action<string>, string, object][] = [
	[impostorAckRole(2), 'game.ack_role', { round: 2 }],
	[impostorSubmitClue(2, 5, 'red'), 'game.submit_clue', { round: 2, turn: 5, text: 'red' }],
	[impostorDraftClue(2, 5, 're'), 'game.draft_clue', { round: 2, turn: 5, text: 're' }],
	[impostorSkipTurn(2, 5), 'game.skip_turn', { round: 2, turn: 5 }],
	[impostorMarkSuspect(2, caro), 'game.mark_suspect', { round: 2, target: caro }],
	[impostorReadyToVote(2), 'game.ready_to_vote', { round: 2 }],
	[impostorStartVote(2), 'game.start_vote', { round: 2 }],
	[impostorCastVote(2, caro), 'game.cast_vote', { round: 2, target: caro }],
	[impostorGuessWord(2, 7), 'game.guess_word', { round: 2, option: 7 }],
	[impostorNextRound(2), 'game.next_round', { round: 2 }],
	[impostorFinish(2), 'game.finish', { round: 2 }],
];

describe('the Impostor’s actions', () => {
	it('each name their type and carry their round, and their turn where they take one', () => {
		for (const [action, type, payload] of ACTIONS) {
			expect(action.type).toBe(type);
			expect(action.payload, type).toEqual(payload);
		}
	});

	it('take a suspect mark back with null, and send an empty draft to clear it', () => {
		expect(impostorMarkSuspect(3, null).payload).toEqual({ round: 3, target: null });
		expect(impostorDraftClue(3, 0, '').payload).toEqual({ round: 3, turn: 0, text: '' });
	});

	it('may each be refused as from no seat, too late, or in the wrong phase', () => {
		for (const [action, type] of ACTIONS) {
			for (const code of IMPOSTOR_ERROR_CODES) expect(action.errors, type).toContain(code);
		}
		for (const code of IMPOSTOR_ERROR_CODES) expect(GAME_ERROR_CODES).toContain(code);
	});

	it('list the codes each may be refused with besides', () => {
		const besides = (action: Action<string>) =>
			action.errors.filter((code) => !(IMPOSTOR_ERROR_CODES as readonly string[]).includes(code));
		expect(besides(impostorAckRole(1))).toEqual([]);
		expect(besides(impostorReadyToVote(1))).toEqual([]);
		// Moving on from what's over: anyone seated in a public room, which has no host.
		for (const host of [impostorNextRound(1), impostorFinish(1)]) {
			expect(besides(host)).toEqual(['not_host']);
		}
		// Cutting someone short: nobody in a public room.
		for (const host of [impostorSkipTurn(1, 0), impostorStartVote(1)]) {
			expect(besides(host)).toEqual(['not_host', 'public_room']);
		}
		expect(besides(impostorSubmitClue(1, 0, 'red'))).toEqual([
			'not_your_turn',
			'clue_empty',
			'clue_too_long',
			'blocked_word',
			'clue_repeated',
			'clue_contains_word',
		]);
		expect(besides(impostorDraftClue(1, 0, 'r'))).toEqual(['not_your_turn', 'clue_too_long']);
		expect(besides(impostorMarkSuspect(1, caro))).toEqual([
			'self_target',
			'invalid_target',
			'rate_limited',
		]);
		expect(besides(impostorCastVote(1, caro))).toEqual(['self_vote', 'invalid_target']);
		expect(besides(impostorGuessWord(1, 0))).toEqual([
			'not_impostor',
			'invalid_option',
			'no_attempts',
			'already_tried',
		]);
		const code: ImpostorClueErrorCode = 'clue_contains_word';
		// @ts-expect-error: a vote never answers it.
		const other: ImpostorVoteErrorCode = 'clue_contains_word';
		expect(impostorSubmitClue(1, 0, 'red').errors).toContain(code);
		expect(impostorCastVote(1, caro).errors).not.toContain(other);
	});
});

describe('the keys the room keeps the audience’s votes under', () => {
	it('name a ballot by its round, a runoff’s with an r', () => {
		expect(impostorBallotKey(2, false)).toBe('v2');
		expect(impostorBallotKey(2, true)).toBe('v2r');
		expect(impostorBallotKey(10, false)).toBe('v10');
	});

	it('name the guess of the word by its round', () => {
		expect(impostorGuessKey(3)).toBe('g3');
	});
});
