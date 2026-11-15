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

/**
 * What the card's room is read against: the part that scrolls, or where it sits in the middle of
 * the height, as on a computer, the place it would take filling it, from `top` to `bottom` of the
 * game's place, between the header and the foot. The room the card asks grows a part in the middle
 * and moves it, and so its foot under the card again, as it grows; the place it would fill stays.
 */
export function placeOf(
	part: CardBox,
	between: { readonly top: number; readonly bottom: number } | null,
): CardBox {
	if (between === null) return part;
	return {
		left: part.left,
		top: between.top,
		width: part.width,
		height: between.bottom - between.top,
	};
}
