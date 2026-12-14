// The Zapping's options as the room's lobby holds them, the pace they match, what the advanced
// options offer, a change to them as an action, and the games that can come up as the production
// client's chips pick them. What the host changes goes to the room built from the options the room
// holds, since one left out would take its default. A pace sets every option, so the options the
// room holds alone say which pace they match, or "Custom".
// No game listed means every game of the wheel, the server's included where this app lacks one. So
// "all of them" is sent as none only while this app can play a round of every game of the wheel, and
// otherwise as the list of those it can, so that the wheel never lands on a game this app can't play;
// a list of every one this app has reads as all of them too. A list never goes with fewer games than
// the API takes, so the last ones on can't go.
import { matchingPace, sameOption, type LobbySnapshot, type Pace } from '@partydita/game-kit';
import {
	readShuffleOptions,
	selectShuffle,
	SHUFFLE_PRESET_MINUTES,
	SHUFFLE_PRESETS,
	SHUFFLE_RANGES,
	SHUFFLE_WHEEL,
	type Action,
	type GameId,
	type SelectGameErrorCode,
	type ShuffleOptions,
} from '@partydita/protocol';

/** The id the room names the Zapping by. */
export const SHUFFLE: GameId = 'shuffle';

/** About how long each pace plays, in minutes. */
export const PACE_MINUTES: Readonly<Record<Pace, number>> = SHUFFLE_PRESET_MINUTES;

/** The rounds the advanced options offer, as the production client's lobby does, within the API's range. */
export const STAGE_CHOICES = [2, 5, 8, 10, 12] as const;

const OFFERED_STAGES: readonly number[] = STAGE_CHOICES;

/**
 * The rounds the chip offers with the room holding `held`: `STAGE_CHOICES`, and where the room holds
 * another count, as a public room's short match, that one too, in its place among them, so that what
 * the room holds always shows picked as a choice of its own.
 */
export function stageChoices(held: number): readonly number[] {
	return OFFERED_STAGES.includes(held)
		? OFFERED_STAGES
		: [...OFFERED_STAGES, held].sort((a, b) => a - b);
}

/** The fewest games a list may name, as the API takes them. */
export const FEWEST_GAMES = SHUFFLE_RANGES.games.min;

/**
 * The Zapping's options as the room holds them: none while it holds another game, or none at all,
 * and none when they're off the API's shape.
 */
export function shuffleOptionsOf(lobby: LobbySnapshot): ShuffleOptions | undefined {
	const { selected } = lobby;
	if (selected?.id !== SHUFFLE) return undefined;
	try {
		return readShuffleOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Whether the room holds the Zapping with every option `change` names as it names it. */
export function holdsShuffle(lobby: LobbySnapshot, change: Partial<ShuffleOptions>): boolean {
	const held = shuffleOptionsOf(lobby);
	return (
		held !== undefined &&
		Object.entries(change).every(([key, value]) =>
			sameOption(held[key as keyof ShuffleOptions], value),
		)
	);
}

/**
 * Picks the Zapping with `change` over the options the room holds, or alone while it holds none.
 * Null when an option is out of the range the server takes.
 */
export function changeShuffle(
	lobby: LobbySnapshot,
	change: Partial<ShuffleOptions>,
): Action<SelectGameErrorCode> | null {
	return selectShuffle({ ...shuffleOptionsOf(lobby), ...change });
}

/**
 * The games of the wheel this app can play a round of, of `rounds`, the games the app hands the
 * lobby, in the wheel's order: the lobby's chips. One the wheel doesn't list has none.
 */
export function offeredOf(rounds: readonly { readonly id: string }[]): readonly GameId[] {
	return SHUFFLE_WHEEL.filter((id) => rounds.some((game) => game.id === id));
}

/**
 * The games to send for all of them: none while `offered` is every game of the wheel, and the list
 * of those this app can play otherwise. None too where it can play fewer than the API takes in a
 * list, which can only be all of them.
 */
export function allGames(offered: readonly string[]): readonly string[] {
	return offered.length === SHUFFLE_WHEEL.length || offered.length < FEWEST_GAMES ? [] : offered;
}

/** Whether `held` names all the games: none, or every one this app can play. */
function namesAll(held: readonly string[], offered: readonly string[]): boolean {
	return held.length === 0 || (offered.length >= FEWEST_GAMES && sameOption(held, offered));
}

/** Picks the Zapping at `pace`: every option, as the pace sets them all, all its games as `allGames`. */
export function setPace(
	lobby: LobbySnapshot,
	pace: Pace,
	offered: readonly string[],
): Action<SelectGameErrorCode> | null {
	return changeShuffle(lobby, { ...SHUFFLE_PRESETS[pace], games: allGames(offered) });
}

/** The pace every option of which the room holds, all its games however they're named, or null for "Custom". */
export function paceOf(options: ShuffleOptions, offered: readonly string[]): Pace | null {
	const games = namesAll(options.games, offered) ? [] : options.games;
	return matchingPace(SHUFFLE_PRESETS, { ...options, games });
}

/** The games on, of `offered`, in the wheel's order: every one where the room holds none. */
export function chosenGames(
	held: readonly string[],
	offered: readonly string[],
): readonly string[] {
	return held.length === 0 ? offered : offered.filter((id) => held.includes(id));
}

/**
 * The games to send with `id` on, or off, over those the room holds, in the wheel's order, and all
 * of them as `allGames` where every one is on. A press says which, rather than flip it, so that it
 * lands right on whatever the room holds by its turn. Null where it would leave fewer than the API
 * takes, as the last ones on going: those can't change.
 */
export function withGame(
	held: readonly string[],
	offered: readonly string[],
	id: string,
	on: boolean,
): readonly string[] | null {
	const chosen = chosenGames(held, offered);
	const next = offered.filter((each) => (each === id ? on : chosen.includes(each)));
	if (next.length < FEWEST_GAMES) return null;
	return next.length === offered.length ? allGames(offered) : next;
}
