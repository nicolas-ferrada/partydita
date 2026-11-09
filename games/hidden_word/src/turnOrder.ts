// Who plays when, as the production client's turn order shows it under the header during the turns:
// the word's seats in turn order, whose turn it is, and who comes next, as the view says, never
// worked out here. And how wide its seats are: roomy with an arrow between each two where they all
// fit, narrower with no arrows where they don't, and scrolled to keep the turn's seat in the middle
// where even that doesn't fit.
import type { HiddenWordGame } from '@partydita/protocol';

/** What the turn order shows. */
export interface TurnOrder {
	/** The word's players in turn order, those still at the table. */
	readonly seats: readonly string[];
	/** Whose turn it is. */
	readonly current: string;
	/** Who plays after them, as the view says, or null where it says none or doesn't say. */
	readonly next: string | null;
}

/**
 * The turn order a view shows: during a turn, for a word of more than one player, the word's order
 * from its first turn, without who left the table. Null where none shows.
 */
export function turnOrderOf(game: HiddenWordGame | null): TurnOrder | null {
	if (game?.phase !== 'turn' || game.view.order.length <= 1) return null;
	const { order, players, turnOf, next } = game.view;
	return {
		seats: order.filter((id) => players.includes(id)),
		current: turnOf,
		next: next ?? null,
	};
}

/** A seat, roomy, and the arrow between two. */
const SEAT = 56;
const ARROW = 16;
/** The narrowest seat, which still holds the framed avatar on the turn, and the gap between two. */
const NARROW_SEAT = 40;
const NARROW_GAP = 4;
/** Under it, the avatars are smaller, so that the framed one on the turn fits its seat. */
const SMALL_UNDER = 46;

/** How the seats sit in the row. */
export interface SeatLayout {
	/** No arrows between them, and narrower seats. */
	readonly narrow: boolean;
	/** A seat's width, in CSS pixels. */
	readonly seat: number;
	/** The avatars are smaller. */
	readonly small: boolean;
	/** Between two seats, in CSS pixels, which the row sets: none where arrows stand between them. */
	readonly gap: number;
	/** From one seat's start to the next's, in CSS pixels. */
	readonly step: number;
}

/** How `count` seats sit in a row `width` wide, or as wide as they like where it's unknown. */
export function seatLayout(count: number, width: number | undefined): SeatLayout {
	const narrow = width !== undefined && count * SEAT + (count - 1) * ARROW > width;
	if (!narrow) return { narrow, seat: SEAT, small: false, gap: 0, step: SEAT + ARROW };
	const seat = Math.min(SEAT, Math.max(NARROW_SEAT, (width - (count - 1) * NARROW_GAP) / count));
	return { narrow, seat, small: seat < SMALL_UNDER, gap: NARROW_GAP, step: seat + NARROW_GAP };
}

/**
 * Where a row that scrolls goes to show the seat at `index` in its middle: from 0 to `max`, its
 * furthest, in CSS pixels. A row `viewport` wide.
 */
export function centerOn(index: number, layout: SeatLayout, viewport: number, max: number): number {
	const middle = index * layout.step + layout.seat / 2 - viewport / 2;
	return Math.min(max, Math.max(0, middle));
}
