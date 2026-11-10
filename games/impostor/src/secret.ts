// The Impostor's secret card, in streamer mode: the player's own card for the round, their word or
// that they're the impostor, which shows nowhere else then, and what turns it face down: each new
// round, never a phase within one. There's none without a card of the player's own, as for one who
// watches, the audience's seat, or the round's result, where the word is public.
import type { Card, Screen } from './screen';

export interface Secret {
	/** What it holds. */
	readonly card: Exclude<Card, { readonly kind: 'none' }>;
	/** The card turns face down as this changes. */
	readonly turnDownOn: number;
}

export function secretOf({
	streamerMode,
	card,
	game,
}: Pick<Screen, 'streamerMode' | 'card' | 'game'>): Secret | null {
	if (!streamerMode || card.kind === 'none' || game === null) return null;
	return { card, turnDownOn: game.view.round };
}
