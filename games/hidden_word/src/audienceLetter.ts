// The audience's vote under the letter its seat just asked for, as the turn's line shows it: the
// room's last closed vote, where it's this game's and the letter it played is the one the turn's
// last move says the seat asked for, so that the line never says another turn's vote. The room
// names the vote by a key of its own, which the screen only hands on, and an option by its place in
// the view's alphabet. Never who voted.
import { AUDIENCE_SEAT, type AudienceVote, type HiddenWordView } from '@partydita/protocol';
import { HIDDEN_WORD } from './lobby/options';

/**
 * The key of the room's `last` vote where it's the seat's letter the view's last move asked for, or
 * null for any other vote, none, and a last move that isn't the seat's letter.
 */
export function audienceLetterKey(
	last: AudienceVote | null,
	view: Pick<HiddenWordView, 'alphabet' | 'last'>,
): string | null {
	const move = view.last;
	if (last === null || last.game !== HIDDEN_WORD) return null;
	if (move?.kind !== 'letter' || move.by !== AUDIENCE_SEAT) return null;
	return [...view.alphabet][last.value] === move.letter ? last.key : null;
}
