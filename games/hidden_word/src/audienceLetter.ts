// The key of the audience's vote under the letter its seat just asked for, as the turn's line shows
// it: the key the room keeps the vote on the seat's turn under, which the line matches the room's
// last vote by, so that it never says another turn's vote. Never who voted.
import { AUDIENCE_SEAT, hiddenWordVoteKey, type HiddenWordView } from '@partydita/protocol';

/**
 * The key of the vote on the seat's turn whose letter the view's last move is, or null where the
 * last move isn't the seat's letter. The view's `turn` counts every turn of the game, so the seat's
 * is the one before it. A turn that passed since with no move of its own, as one who left skipped,
 * names a turn the audience never voted on, so the line shows nothing rather than another's vote.
 */
export function audienceLetterKey(
	view: Pick<HiddenWordView, 'round' | 'turn' | 'last'>,
): string | null {
	const move = view.last;
	if (move?.kind !== 'letter' || move.by !== AUDIENCE_SEAT) return null;
	return hiddenWordVoteKey(view.round, view.turn - 1);
}
