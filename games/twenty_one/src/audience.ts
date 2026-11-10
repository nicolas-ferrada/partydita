// The audience's play on its seat's hand, as the production client's: each decision of the seat's
// hand, by the key the room keeps its votes under, the hand and the seat's card count; the member's
// vote on it, shown at once and kept, since the room answers a vote with no view of it, until the
// decision is another; and, once the room shows it, the seat's last decision of the hand on screen,
// in the buttons' words. Never who voted, and nothing here is logged.
import { shownChoice, type ChoiceTap, type GameTranslate } from '@partydita/game-kit';
import {
	TWENTY_ONE_VOTES,
	twentyOneVoteHand,
	twentyOneVoteKey,
	type AudienceVote,
} from '@partydita/protocol';
import { TWENTY_ONE } from './lobby/options';
import type { Decision, ShownCards } from './mine';
import type { en } from './texts/en';

/**
 * The decision open on the seat's hand `hand`, whose cards show as `mine`, by the key the room
 * keeps its votes under: its card count is the table's too, before the seat's own view comes.
 */
export function decisionKeyOf(hand: number, mine: ShownCards): string {
	return twentyOneVoteKey(hand, mine.cards.length + mine.hidden);
}

/**
 * The member's vote on the decision open, `question`: their last tap on it, while its ask is on its
 * way and once the room took it, whatever view of the seat comes; none once it failed.
 */
export function votedOf(
	tap: ChoiceTap<Decision> | null,
	now: {
		readonly question: string;
		/** Their private view now: the seat's. */
		readonly heard: unknown;
		/** The tap's ask was refused or got no answer. */
		readonly failed: boolean;
	},
): Decision | null {
	return shownChoice(tap, { ...now, server: null, audience: true });
}

/**
 * The key of the room's `last` vote where it's 21's, on a decision of the hand `hand`, which the
 * line under it shows; null for any other, and where the room holds none.
 */
export function handVoteKeyOf(last: AudienceVote | null, hand: number): string | null {
	if (last === null || last.game !== TWENTY_ONE) return null;
	return twentyOneVoteHand(last.key) === hand ? last.key : null;
}

/** An option of the audience's vote, by the index the room counts it under, in the buttons' words. */
export function voteWordOf(t: GameTranslate<typeof en>, index: number): string {
	const decision = TWENTY_ONE_VOTES[index];
	return decision === undefined ? '' : t(`hand.${decision}`);
}
