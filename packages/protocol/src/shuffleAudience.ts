// The Zapping's audience votes: the room keeps each under the Zapping, with a key that names the
// round before the round game's own key, so that a vote of one round never reads as another's.

/**
 * The round game's own key of a vote the room keeps under the Zapping (`AudienceVote`, game
 * `shuffle`), `"<stage>@<spinAt>:<key>"`: only for the round its view names, by its stage and its
 * wheel's spin. Null for another round's, the same stage's before the host skipped its game
 * included, and for a key off that shape.
 */
export function shuffleRoundVoteKey(
	key: string,
	round: { readonly stage: number; readonly spinAt: number },
): string | null {
	const colon = key.indexOf(':');
	if (colon < 0 || key.slice(0, colon) !== `${round.stage}@${round.spinAt}`) return null;
	return key.slice(colon + 1);
}
