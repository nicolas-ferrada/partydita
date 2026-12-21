// What a seated player asks of the running Garabato en cadena: a turn's draft and delivery, with the
// turn they're for, so that one from a turn that's over never lands on the next; another idea; the
// host's hurry and everyone's "me encanta" in the reveal, with the album and the step they're for;
// the podium's end; the host's hiding of a drawing; and a member's report of one. And the codes each
// may be refused with.
import type { Action } from './roomActions';

/**
 * A phrase's or a description's shortest and longest length, in characters once the server cleaned
 * it: its control characters out and its spaces single. Out of them is `bad_text`, so a field holds
 * no more than `max`.
 */
export const DOODLE_TEXT = { min: 3, max: 60 } as const;

/**
 * A draft (`doodleDraft`): the server takes a text up to `max` characters, checked only as the turn
 * closes, and one goes out `pauseMs` after the player stops changing it, and once more as the turn's
 * clock runs out.
 */
export const DOODLE_DRAFT = { max: 120, pauseMs: 1_500 } as const;

/**
 * A drawing's most bytes, before base64 (16 KB, 21,848 characters on the wire): more is
 * `bad_drawing`. Its format is game-kit's (`draw/encode.ts`).
 */
export const DOODLE_DRAWING_MAX_BYTES = 16 * 1024;

/**
 * Codes any of the game's actions may be refused with, besides any action's (`ACTION_ERROR_CODES`):
 * - `not_in_game`: the player isn't seated, or left.
 * - `wrong_phase`: not in this phase.
 * - `stale`: for a turn that is over; in the reveal, for another album, or behind the screen. Too
 *   late: ignore it.
 */
export const DOODLE_CHAIN_ERROR_CODES = ['not_in_game', 'wrong_phase', 'stale'] as const;

/**
 * - `too_late`: past the turn's clock and its moment more.
 * - `bad_text`: not a string, or over `DOODLE_DRAFT`'s `max`.
 * - `bad_drawing`: not a drawing, or over `DOODLE_DRAWING_MAX_BYTES`.
 */
export const DOODLE_DRAFT_ERROR_CODES = [
	...DOODLE_CHAIN_ERROR_CODES,
	'too_late',
	'bad_text',
	'bad_drawing',
] as const;

export type DoodleDraftErrorCode = (typeof DOODLE_DRAFT_ERROR_CODES)[number];

/**
 * - `too_late`: past the turn's clock and its moment more.
 * - `bad_text`: shorter or longer than `DOODLE_TEXT` once cleaned, a link or a mention, or no letter.
 * - `blocked_word`: a word on the moderation list, a stricter one while someone streams.
 * - `bad_drawing`: not a drawing, or over `DOODLE_DRAWING_MAX_BYTES`.
 */
export const DOODLE_DONE_ERROR_CODES = [
	...DOODLE_CHAIN_ERROR_CODES,
	'too_late',
	'bad_text',
	'blocked_word',
	'bad_drawing',
] as const;

export type DoodleDoneErrorCode = (typeof DOODLE_DONE_ERROR_CODES)[number];

/** `no_ideas_left`: none left to ask for this game. */
export const DOODLE_IDEA_ERROR_CODES = [...DOODLE_CHAIN_ERROR_CODES, 'no_ideas_left'] as const;

export type DoodleIdeaErrorCode = (typeof DOODLE_IDEA_ERROR_CODES)[number];

/**
 * - `not_host`: only the host may.
 * - `bad_step`: past the album's end.
 */
export const DOODLE_NEXT_ERROR_CODES = [
	...DOODLE_CHAIN_ERROR_CODES,
	'not_host',
	'bad_step',
] as const;

export type DoodleNextErrorCode = (typeof DOODLE_NEXT_ERROR_CODES)[number];

/**
 * - `own_step`: the player's own step.
 * - `bad_step`: one that doesn't exist, isn't shown yet, or is a bot's or filled.
 */
export const DOODLE_LIKE_ERROR_CODES = [
	...DOODLE_CHAIN_ERROR_CODES,
	'own_step',
	'bad_step',
] as const;

export type DoodleLikeErrorCode = (typeof DOODLE_LIKE_ERROR_CODES)[number];

/** `not_host`: only the host may. */
export const DOODLE_FINISH_ERROR_CODES = [...DOODLE_CHAIN_ERROR_CODES, 'not_host'] as const;

export type DoodleFinishErrorCode = (typeof DOODLE_FINISH_ERROR_CODES)[number];

/** What a turn takes: a text, in the writing and a description, or a drawing, in base64. */
export type DoodleWork = { readonly text: string } | { readonly drawing: string };

/**
 * What the player has so far in `turn`, kept in the room's memory: the last one counts as the turn
 * closes. A text isn't checked until then.
 */
export function doodleDraft(turn: number, work: DoodleWork): Action<DoodleDraftErrorCode> {
	return { type: 'game.draft', payload: { turn, ...work }, errors: DOODLE_DRAFT_ERROR_CODES };
}

/** Delivers the player's work in `turn` ("Done"): checked now, and sent again to change it. */
export function doodleDone(turn: number, work: DoodleWork): Action<DoodleDoneErrorCode> {
	return { type: 'game.done', payload: { turn, ...work }, errors: DOODLE_DONE_ERROR_CODES };
}

/** Another phrase from the deck in the player's private view, in the writing. */
export function doodleAskIdea(turn: number): Action<DoodleIdeaErrorCode> {
	return { type: 'game.idea', payload: { turn }, errors: DOODLE_IDEA_ERROR_CODES };
}

/**
 * The host's hurry in the reveal: the album on screen moves on from `step`, the one on their screen,
 * to the step after it, or from its last step to the next album.
 */
export function doodleNext(album: number, step: number): Action<DoodleNextErrorCode> {
	return { type: 'game.next', payload: { album, step }, errors: DOODLE_NEXT_ERROR_CODES };
}

/** The player's "me encanta" for `album`, on its `step`: one per album, which another moves. */
export function doodleLike(album: number, step: number): Action<DoodleLikeErrorCode> {
	return { type: 'game.like', payload: { album, step }, errors: DOODLE_LIKE_ERROR_CODES };
}

/** The host's way from the podium back to the lobby. */
export function doodleFinish(): Action<DoodleFinishErrorCode> {
	return { type: 'game.finish', errors: DOODLE_FINISH_ERROR_CODES };
}

/**
 * - `not_host`: only the host may.
 * - `bad_step`: one that doesn't exist or isn't shown yet, a text, or a blank drawing.
 */
export const DOODLE_HIDE_ERROR_CODES = [
	...DOODLE_CHAIN_ERROR_CODES,
	'not_host',
	'bad_step',
] as const;

export type DoodleHideErrorCode = (typeof DOODLE_HIDE_ERROR_CODES)[number];

/**
 * The host's hiding of the drawing at `step` of `album`, already shown, in the reveal or on the
 * podium, also while they watch: for everyone, for the rest of the game. Its view keeps the step,
 * `hidden`, with no blob, and nobody reads it again nor gives it a "me encanta"; the ones it had
 * stay, and so do its points. Hiding one already hidden changes nothing.
 */
export function doodleHide(album: number, step: number): Action<DoodleHideErrorCode> {
	return { type: 'game.hide', payload: { album, step }, errors: DOODLE_HIDE_ERROR_CODES };
}

/**
 * `bad_target`: a drawing the player may not report: one they may not read now (`readBlob`), their
 * own, a bot's, one the game filled in, or one the host hid.
 */
export const DOODLE_REPORT_ERROR_CODES = ['bad_target'] as const;

export type DoodleReportErrorCode = (typeof DOODLE_REPORT_ERROR_CODES)[number];

/**
 * A member's report of the drawing with blob id `drawing`, seated or watching, never the audience's:
 * the server reports its author, for a person to review, with a copy of the drawing. Nothing shows
 * to the room, and the answer is an `ack`. The player stops seeing it on their own screen at once,
 * for the rest of the game: the server keeps nothing of that. It's the room's `room.report`, kept
 * with the game's actions since only its screen sends it, out of the entry's.
 */
export function doodleReport(drawing: string): Action<DoodleReportErrorCode> {
	return { type: 'room.report', payload: { drawing }, errors: DOODLE_REPORT_ERROR_CODES };
}
