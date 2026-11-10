// The audience's vote as the line under a reveal says it: the room's last closed vote, only where
// it's the game's own on what the reveal shows, with the seat's option's share of every vote, from
// the server's counts. Never who voted.
import type { AudienceVote } from '@partydita/protocol';

/** The audience's vote, as its line says it. */
export interface AudienceShare {
	/** The option the seat played, by its index, as the game numbers its options. */
	readonly value: number;
	/** That option's share of every vote, in whole percent, a half rounded up. */
	readonly percent: number;
}

/**
 * The room's `last` vote, where it's `vote`'s: the game's, by the id the room names it by, on the
 * key the game gives what was voted on. Null for any other, and while the room holds it back.
 */
export function audienceVoteIn(
	last: AudienceVote | null,
	vote: { readonly game: string; readonly key: string },
): AudienceShare | null {
	if (last === null || last.game !== vote.game || last.key !== vote.key) return null;
	const total = last.counts.reduce((sum, count) => sum + count, 0);
	const behind = last.counts[last.value] ?? 0;
	return { value: last.value, percent: total === 0 ? 0 : Math.round((behind * 100) / total) };
}
