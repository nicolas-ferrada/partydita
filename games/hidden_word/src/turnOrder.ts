// Who plays when, as the production client's turn order shows it under the header during the turns:
// the word's seats in turn order, whose turn it is, and who comes next, as the view says, never
// worked out here. And how its seats are laid out: bigger the fewer play, roomy with an arrow between
// each two where they all fit, narrower with no arrows where they don't, and scrolled to keep the
// turn's seat in the middle where even that doesn't fit.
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

/** A full table, twelve, as many as a game seats, and up to how many the seats are their biggest. */
const FULL = 12;
const FEW = 4;
/** How much bigger than at a full table the seats are with few at the word. */
const MOST = 2;

/**
 * How big the seats are for `count` at the word, as a share of a full table's: twice with up to
 * four, then an eighth less for each one more, down to a full table's from twelve.
 */
export function seatScale(count: number): number {
	const more = Math.min(FULL, Math.max(FEW, count)) - FEW;
	return MOST - ((MOST - 1) * more) / (FULL - FEW);
}

/** At a full table: a seat, roomy, and the arrow between two. */
const SEAT = 56;
const ARROW = 16;
/** The narrowest seat, which still holds the framed avatar on the turn, and the gap between two. */
const NARROW_SEAT = 40;
const NARROW_GAP = 4;
/** At a full table: an avatar and the turn's, and a name's size. */
const FACE = 26;
const TURN_FACE = 34;
const NAME = 13;
/** Under it, the avatars are smaller, so that the framed one on the turn fits its seat. */
const SMALL_UNDER = 46;
const SMALL_FACE = 24;
const SMALL_TURN_FACE = 30;
/** How much of what the avatars grow the names grow. */
const NAME_GROWTH = 1 / 3;

/** How the seats sit in the row, and how big what they show is. */
export interface SeatLayout {
	/** No arrows between them, and narrower seats. */
	readonly narrow: boolean;
	/** A seat's width, in CSS pixels. */
	readonly seat: number;
	/** An avatar's size, and the turn's, bigger, in CSS pixels. */
	readonly face: number;
	readonly turnFace: number;
	/** A name's size, in CSS pixels. */
	readonly name: number;
	/** Between two seats, in CSS pixels, which the row sets: none where arrows stand between them. */
	readonly gap: number;
	/** From one seat's start to the next's, in CSS pixels. */
	readonly step: number;
}

/**
 * How `count` seats sit in a row `width` wide, or as wide as they like where it's unknown: as big as
 * the count says (`seatScale`), and where that doesn't fit, narrower with no arrows, their avatars
 * and names following the seat down to a full table's, before the row scrolls.
 */
export function seatLayout(count: number, width: number | undefined): SeatLayout {
	const scale = seatScale(count);
	const narrow = width !== undefined && count * SEAT * scale + (count - 1) * ARROW > width;
	const seat = narrow
		? Math.min(SEAT * scale, Math.max(NARROW_SEAT, (width - (count - 1) * NARROW_GAP) / count))
		: SEAT * scale;
	const grown = Math.max(1, Math.min(scale, seat / SEAT));
	const small = seat < SMALL_UNDER;
	return {
		narrow,
		seat,
		face: Math.round((small ? SMALL_FACE : FACE) * grown),
		turnFace: Math.round((small ? SMALL_TURN_FACE : TURN_FACE) * grown),
		name: Math.round(NAME * (1 + (grown - 1) * NAME_GROWTH)),
		gap: narrow ? NARROW_GAP : 0,
		step: seat + (narrow ? NARROW_GAP : ARROW),
	};
}

/**
 * Where a row that scrolls goes to show the seat at `index` in its middle: from 0 to `max`, its
 * furthest, in CSS pixels. A row `viewport` wide.
 */
export function centerOn(index: number, layout: SeatLayout, viewport: number, max: number): number {
	const middle = index * layout.step + layout.seat / 2 - viewport / 2;
	return Math.min(max, Math.max(0, middle));
}
