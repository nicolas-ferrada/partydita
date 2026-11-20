// How 21's cards come in, as the production client deals them: from the deck, a hand's first two
// cards round the table in the players' order, one after another, and a card hit later at once;
// round the seats whose cards the screen draws, where it draws only some, as its own table's. Only
// a hand this screen saw dealt deals, the game's first included where the game started on this
// screen, as a round of a match's does as its round starts: a screen that comes in mid-hand, or as
// the room opens again, shows the cards in place, as the production client's own rule for motion
// says, whose cards flew in again on every mount.
import type { GameSnapshot } from '@partydita/game-kit';
import { GAME_OVER_PHASE, type TwentyOneGame } from '@partydita/protocol';
import { NATURAL_NEWS_MS } from './cheer';
import type { Screen } from './screen';

/** The time between two cards of the deal. */
export const DEAL_STEP_MS = 90;

/** The cards each seat is dealt as the hand starts: those go round the table. */
const DEALT = 2;

/** The game's first hand. */
const FIRST_HAND = 1;

/** A seat's place in the deal: its own among the seats dealt in, and how many they are. */
export interface DealPlace {
	readonly seat: number;
	readonly seats: number;
}

/** A hand's seats, as its view has them: who plays, in their order, and who was dealt in. */
type Table = {
	readonly players: readonly string[];
	readonly hands: Readonly<Record<string, unknown>>;
};

/** Whether `id` was dealt into the hand: never Object's own keys, for an id as `constructor`. */
const dealt = (view: Table, id: string): boolean =>
	Object.prototype.hasOwnProperty.call(view.hands, id);

/** The seats the deal goes round: those dealt into the hand, in the players' order. */
export function dealtSeats(view: Table): string[] {
	return view.players.filter((id) => dealt(view, id));
}

/**
 * Where `id` sits in the deal of the hand, or null where they weren't dealt in. Where the screen
 * draws the cards of some seats alone, as a player's of their own table, the deal goes round those
 * (`among`), in the players' order, so that no card waits on one nobody sees fly.
 */
export function dealPlaceOf(view: Table, id: string, among?: readonly string[]): DealPlace | null {
	const seats = dealtSeats(view).filter((seat) => among === undefined || among.includes(seat));
	const seat = seats.indexOf(id);
	return seat < 0 ? null : { seat, seats: seats.length };
}

/**
 * How long card `card` of the seat at `place`, from 0, waits from the deal before it flies: the first
 * two go round the table, the first to every seat before the second, and any later one, hit after
 * the deal, at once.
 */
export function dealDelay(place: DealPlace, card: number): number {
	return card < DEALT ? DEAL_STEP_MS * (card * place.seats + place.seat) : 0;
}

/**
 * When card `index` of a row comes in, in ms after it shows, or null where it's there already. The
 * cards the row `shown` as it first showed fly with the deal where this screen saw it dealt, at the
 * seat's `place`; elsewhere they're in place. A card that comes after, as one hit, flies at once.
 */
export function arrivalOf(
	index: number,
	{ shown, place }: { readonly shown: number; readonly place: DealPlace | null },
): number | null {
	if (index >= shown) return 0;
	return place === null ? null : dealDelay(place, index);
}

/** What a screen showed of the hands, from one snapshot to the next. */
export interface Seen {
	/** The hand on screen, as it's played or settled, or null, as on the podium. */
	readonly hand: number | null;
	readonly live: boolean;
	/** The game started on this screen (`startedHere`). */
	readonly started: boolean;
}

/**
 * Whether the game started on this screen, as far as its deal goes, at `serverNow` on the server's
 * clock: where the room said it started while the player was in it; or, as a round of a match, which
 * never says so since the wheel said the game's line, where the hand on screen was dealt within the
 * time a deal is news. A round's game is mounted as its round starts, so its hand deals as a game's
 * that started here does, and a screen that comes in later in the round, as on joining the room or
 * opening the app again, shows it in place.
 */
export function startedHere(
	{ started, asRound = false }: Pick<GameSnapshot, 'started' | 'asRound'>,
	game: TwentyOneGame | null,
	serverNow: number | null,
): boolean {
	if (started) return true;
	if (!asRound || game === null || serverNow === null) return false;
	return serverNow - game.view.dealtAt <= NATURAL_NEWS_MS;
}

/** What `screen` shows of the hands, in a game that `started` on this screen. */
export function seenOf({ game, live }: Screen, started: boolean): Seen {
	return {
		hand: game === null || game.phase === GAME_OVER_PHASE ? null : game.view.hand,
		live,
		started,
	};
}

/**
 * Whether the hand `now` shows is one this screen saw dealt, coming after `before`: another hand,
 * the room live then and now, so that one that came as it opened again isn't; or, on the screen's
 * first, the game's first hand, where the game started on this screen.
 */
export function sawDealt(before: Seen | null, now: Seen): boolean {
	if (now.hand === null || !now.live) return false;
	if (before === null) return now.started && now.hand === FIRST_HAND;
	return before.live && before.hand !== now.hand;
}
