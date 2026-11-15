// The room a game's phase leaves at its foot while the secret card covers it, so that what the phase
// shows last can be scrolled up clear of the card: the card still goes anywhere and covers what the
// player puts it over, and nothing the phase holds stays out of reach under it.
import { CARD_GAP, type CardBox } from './secretSpot';

/**
 * The room the part of the phase that scrolls leaves at its foot, in whole CSS pixels, with the
 * card at `card` over it, both from the game's place's top left: from the card's top to the part's
 * foot, and the card's gap, while the card covers that foot, never more than the part is tall. None
 * where the card sits beside the part, under it, as over a foot fixed under the phase, or higher up,
 * its own foot more than its height above the part's.
 */
export function roomUnder(card: CardBox, body: CardBox): number {
	const across = card.left < body.left + body.width && card.left + card.width > body.left;
	const foot = body.top + body.height;
	const covers = card.top < foot && card.top + card.height > foot - card.height;
	if (!across || !covers) return 0;
	return Math.min(body.height, Math.ceil(foot - card.top) + CARD_GAP);
}
