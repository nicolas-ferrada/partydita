// The call that the turn has become the player's, in the middle of the board: "You start!" on the
// word's first move, "Your turn!" when it comes back to them, and to someone in the audience, on its
// seat's turn, that they vote a letter. Once a turn, as it comes, by the room's news, as the turn's
// sound plays: a screen that comes mid-turn, as on joining a game that runs or coming back to it,
// says nothing of that turn, unless the game started while the player was in the room, which the
// room may say a moment after the game's first screen. Never to one who watches.
import type { HiddenWordGame } from '@partydita/protocol';
import { entered } from './news';
import type { Screen } from './screen';
import { waitsOnYou } from './sounds';

/** What the call says: the word's first move is the player's, the turn is theirs, or they vote. */
export type TurnCall = 'start' | 'turn' | 'vote';

/** A call, on the turn it's for, as the view counts turns across the game. */
export interface Called {
	readonly turn: number;
	readonly call: TurnCall;
}

/** What a call on `screen`'s turn says, where the turn is the player's, or null. */
export function callOf(screen: Screen): TurnCall | null {
	const { game } = screen;
	if (game?.phase !== 'turn' || !waitsOnYou(screen)) return null;
	if (screen.inAudience) return 'vote';
	// Nothing has happened yet in the word: the player plays its first move.
	return game.view.last === null ? 'start' : 'turn';
}

/** Whether the screen saw `now`'s turn come, after `before`: another phase, word or turn. */
const came = (before: HiddenWordGame | null, now: HiddenWordGame): boolean =>
	before !== null && (entered(before, now) || before.view.turn !== now.view.turn);

/**
 * Follows the screens the game draws: give it each one, and whether the game started while the
 * player was in the room, and it says the call on the turn on screen, once it's been made, or null.
 */
export function followCalls(): (screen: Screen, started: boolean) => Called | null {
	// The screen before, none before the first.
	let before: HiddenWordGame | null | undefined;
	// The turn the first screen came on, which the room may say a moment later was the game's first.
	let first: number | null = null;
	let called: Called | null = null;
	return (screen, started) => {
		const { game } = screen;
		const was = before;
		before = game;
		if (game?.phase !== 'turn') return null;
		const turn = game.view.turn;
		if (was === undefined) first = turn;
		const call = callOf(screen);
		const news = (was !== undefined && came(was, game)) || (started && turn === first);
		if (call !== null && news && called?.turn !== turn) called = { turn, call };
		return called?.turn === turn ? called : null;
	};
}
