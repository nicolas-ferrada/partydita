// Who one who watches a round of the match follows, "You're watching Beto": one of the round's
// people, drawn at random as the round shows, never the player, and one of its bots only where no
// person plays; another as a tap on their face asks, or as the one followed leaves the match. Kept
// through the standings, whose line says how they did in the round, from its places, and gone as the
// player plays. The screen keeps it alone: nothing of it is sent or saved.
import type { GameSeat, GameTranslate } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type ShuffleGame, type ShuffleRoundResult } from '@partydita/protocol';
import { placeIn } from './standings';
import type { en } from './texts/en';

/** What the screen says of the player, as the follow reads it. */
export interface Follower {
	readonly you: string;
	/** They have no seat in the match, as the screen reads it. */
	readonly watching: boolean;
	/** They're in the room's audience, whose seat plays its rounds: they never follow anyone. */
	readonly inAudience: boolean;
	readonly seats: ReadonlyMap<string, GameSeat>;
}

/**
 * The round's people one who watches may follow, in the room's order: the match's players, never
 * the player nor the audience's seat, the persons among them, or its bots where none is a person.
 * One with no seat in the room is no one to follow.
 */
export function followable(
	players: readonly string[],
	{ you, seats }: Pick<Follower, 'you' | 'seats'>,
): string[] {
	const others = players.filter((id) => id !== you && id !== AUDIENCE_SEAT && seats.has(id));
	const persons = others.filter((id) => seats.get(id)?.bot !== true);
	return persons.length > 0 ? persons : others;
}

/**
 * Who the player follows now, from who they followed `before`: no one while they play, or from the
 * audience. In a round, the one before while they're still one of its people, or else one of them
 * drawn by `random`, from 0 up to 1, as `Math.random` gives; between rounds, the one before, whose
 * round the standings tell.
 */
export function followNow(
	before: string | null,
	screen: Follower,
	game: ShuffleGame | null,
	random: () => number,
): string | null {
	if (!screen.watching || screen.inAudience || game === null) return null;
	if (game.phase !== 'round') return before;
	const people = followable(game.view.players, screen);
	if (before !== null && people.includes(before)) return before;
	return people[Math.floor(random() * people.length)] ?? null;
}

/**
 * Who the player follows after a tap on `id`'s face: them, where they're one of the round's people,
 * or the one before.
 */
export function followTap(
	before: string | null,
	id: string,
	people: readonly string[],
): string | null {
	return people.includes(id) ? id : before;
}

/** How the one followed did in the round: won it, a tie at the top included, placed, or neither. */
export type FollowResult =
	| { readonly kind: 'won' }
	| { readonly kind: 'placed'; readonly place: number }
	| { readonly kind: 'none' };

/** How `id` did in `round`, from its places. */
export function followResultOf(
	round: Pick<ShuffleRoundResult, 'places'>,
	id: string,
): FollowResult {
	const place = placeIn(round, id);
	if (place === null) return { kind: 'none' };
	return place === 1 ? { kind: 'won' } : { kind: 'placed', place };
}

/** The line's key for a place, by English's ordinal ending: the other languages write every one alike. */
export type PlaceKey = 'follow.placeSt' | 'follow.placeNd' | 'follow.placeRd' | 'follow.placeTh';

export function placeKeyOf(place: number): PlaceKey {
	const tens = place % 100;
	if (tens >= 11 && tens <= 13) return 'follow.placeTh';
	switch (place % 10) {
		case 1:
			return 'follow.placeSt';
		case 2:
			return 'follow.placeNd';
		case 3:
			return 'follow.placeRd';
		default:
			return 'follow.placeTh';
	}
}

/** The standings' line of how `name`, the one followed, did in the round, as `result` says. */
export function followLineOf(
	t: GameTranslate<typeof en>,
	name: string,
	result: FollowResult,
): string {
	switch (result.kind) {
		case 'won':
			return t('follow.won', { name });
		case 'placed':
			return t(placeKeyOf(result.place), { name, n: result.place });
		case 'none':
			return t('follow.none', { name });
	}
}
