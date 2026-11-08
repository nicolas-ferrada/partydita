// A game's table before it starts, as its panel shows it: who hosts the room, the game the room
// picked and the Impostor's options as the room holds them, the language of the games' words, and
// who's in the room, bots included. The room's view says all of it. What the host changes goes to
// the room as an action, built from the options the room holds, since one left out would take its
// default.
import type { RoomSnapshot } from '@partydita/core';
import {
	readImpostorOptions,
	selectImpostor,
	type Action,
	type ContentLocale,
	type ImpostorOptions,
	type SelectGameErrorCode,
} from '@partydita/protocol';
import { membersOf, type Member } from './roomMembers';

/** The game the Impostor's table plays, by the id the room gives it. */
export const IMPOSTOR = 'impostor';

export interface Lobby {
	/** The player hosts the room: they pick the game and its options, and start it. */
	readonly host: boolean;
	/** Who hosts it, by name, when anyone does. */
	readonly hostName: string | undefined;
	/** The game the room picked, by its id, if any. */
	readonly selected: string | undefined;
	readonly contentLocale: ContentLocale;
	/** Who's in the room, in its order, bots included. */
	readonly members: readonly Member[];
	/** The room's bots, which it tells only in the lobby. */
	readonly bots: LobbyBots | undefined;
}

export interface LobbyBots {
	/** The room has fewer bots than it may: the host may add one more. */
	readonly more: boolean;
	/** Bots don't play the table's game: they'd watch it. */
	readonly watch: boolean;
}

/** The lobby at the table of `game`, as the room's view and who's online say. */
export function lobbyOf(room: RoomSnapshot, game: string): Lobby {
	const { view } = room;
	const members = membersOf(room);
	const host = members.find((member) => member.host);
	const bots = members.filter((member) => member.bot).length;
	return {
		host: host?.you ?? false,
		hostName: host?.name,
		selected: view.selectedGame?.id,
		contentLocale: view.contentLocale,
		members,
		bots: view.bots && {
			more: bots < view.bots.max,
			watch: view.bots.humansOnly.includes(game),
		},
	};
}

/**
 * The Impostor's options as the room holds them: none while it holds another game, or none at all,
 * and none when they're off the API's shape.
 */
export function impostorOptionsOf(room: RoomSnapshot): ImpostorOptions | undefined {
	const selected = room.view.selectedGame;
	if (selected?.id !== IMPOSTOR) return undefined;
	try {
		return readImpostorOptions(selected.options);
	} catch {
		return undefined;
	}
}

/** Whether the room holds the Impostor with every option `change` names as it names it. */
export function holdsImpostor(
	room: RoomSnapshot | undefined,
	change: Partial<ImpostorOptions>,
): boolean {
	const held = room && impostorOptionsOf(room);
	return (
		held !== undefined &&
		Object.entries(change).every(([key, value]) => held[key as keyof ImpostorOptions] === value)
	);
}

/**
 * Picks the Impostor with `change` over the options the room holds, or over the defaults while it
 * holds none. Null when an option is out of the range the server takes.
 */
export function changeImpostor(
	room: RoomSnapshot | undefined,
	change: Partial<ImpostorOptions>,
): Action<SelectGameErrorCode> | null {
	const held = room && impostorOptionsOf(room);
	return selectImpostor({ ...held, ...change });
}
