// The game running in the room, as the screens tell it: its name in the player's language, from the
// id the room gives it, and whether the player only watches it until the game lets them in. The
// room's view says both: who plays is the game's to decide, never the client's.
import type { MessageKey, RoomSnapshot } from '@partydita/core';

/** A game's name, as a sentence names it. */
export type GameName = Extract<
	MessageKey,
	| 'game.shuffle'
	| 'game.impostor'
	| 'game.tuttiFrutti'
	| 'game.rate'
	| 'game.dilemma'
	| 'game.hiddenWord'
	| 'game.quiz'
	| 'game.twentyOne'
	| 'game.awards'
	| 'game.unknown'
>;

/** Each game's name, by the id the room gives it. */
const NAMES: Readonly<Record<string, GameName>> = {
	shuffle: 'game.shuffle',
	impostor: 'game.impostor',
	tutti_frutti: 'game.tuttiFrutti',
	rate: 'game.rate',
	dilemma: 'game.dilemma',
	hidden_word: 'game.hiddenWord',
	quiz: 'game.quiz',
	twenty_one: 'game.twentyOne',
	awards: 'game.awards',
};

/** A game's name by its id. One this app doesn't know, as a newer server's, is "a game". */
export function gameName(id: string): GameName {
	// Only its own keys: a `constructor` game mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(NAMES, id)
		? (NAMES[id] ?? 'game.unknown')
		: 'game.unknown';
}

export interface RunningGame {
	readonly name: GameName;
	/** The player is a spectator, who joins when the game lets them in. */
	readonly watching: boolean;
}

/** The game running in `room`, if any: none in the lobby, or in no room. */
export function runningGame(room: RoomSnapshot | undefined): RunningGame | undefined {
	const game = room?.view.game;
	if (room === undefined || !game) return undefined;
	const you = room.view.players.find((player) => player.id === room.you);
	return { name: gameName(game.id), watching: you?.role === 'spectator' };
}
