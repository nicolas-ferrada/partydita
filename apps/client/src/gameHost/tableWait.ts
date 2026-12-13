// The table on its way, from its first frame to what it shows: one wait, whose one shape stands for
// everything still coming, the room, the host's pick and the pick's lobby alike, laid out as the
// table will lay them out, so that what comes fades in once, where its shape stood.
import type { RoomView } from '@partydita/protocol';
import { choiceComing, pickAmong, recommendedOf } from './choice';
import { waitsForHost, type LeadRoom } from './mayLead';
import type { ListedGame } from './registry';

/**
 * The room as the table reads it while it waits: who the player is, whether it put them in its
 * audience, and the room's view.
 */
export interface TableRoom extends LeadRoom {
	readonly view: Pick<RoomView, 'hostId' | 'public' | 'players' | 'selectedGame' | 'game'>;
}

/**
 * Whether the table waits: while its room comes, and, the room there, while what it shows under its
 * shape is on its way, as that says (`under`: the host's pick, or the pick's lobby), unless a game
 * runs, which the table leaves to the game's screen. Until it says, what the room holds tells what
 * may come: a lone game's lobby, or the choice's, which nothing has asked for or loaded yet.
 */
export function tableWaits(
	games: readonly ListedGame[],
	room: TableRoom | undefined,
	under: boolean | undefined,
): boolean {
	if (room === undefined) return true;
	if (room.view.game !== null) return false;
	if (under !== undefined) return under;
	const nothingYet = { asked: false, sending: false, lobby: true };
	return (
		games.length === 1 || choiceComing(games, room.view, room.view.hostId === room.you, nothingYet)
	);
}

/** A lobby's shape, laid out as its lobby will be. */
export interface LobbyShape {
	/** How many the lobby lists, as the room has them, or undefined while no room has said. */
	readonly members: number | undefined;
	/** Its game is the one the table recommends, which the lobby marks over the game's name. */
	readonly recommended: boolean;
	/**
	 * The lobby says who picked its game over its name, as it does for everyone but the host where
	 * the host alone picks.
	 */
	readonly pickedBy: boolean;
	/** The lobby is its game's short card alone, as a public room's, which marks nothing. */
	readonly brief: boolean;
}

/** The table's shape, laid out as the table will be. */
export interface TableShape {
	/**
	 * The strip of the games over the lobby, for the host, the square of the game the room will hold
	 * larger, if any; or none.
	 */
	readonly strip: { readonly picked: ListedGame | undefined } | null;
	readonly lobby: LobbyShape;
}

/**
 * The table's shape: the lobby's, under the strip where several games are launched from the table
 * and the player hosts the room, or will, as the player who creates it: a public room has no host,
 * so no strip, and its lobby is its game's short card. The lobby's game, the strip's larger square,
 * is the room's pick, or where the room holds none, the recommended game the host's app picks by
 * itself; a lone game's place has its own. A room the player creates has the player alone in it
 * until it says otherwise.
 */
export function tableShape(
	games: readonly ListedGame[],
	room: TableRoom | undefined,
	creating: boolean,
): TableShape {
	const hosting = room === undefined ? creating : room.view.hostId === room.you;
	const selected = room?.view.selectedGame ?? null;
	const several = games.length > 1;
	const picked = selected === null ? recommendedOf(games) : pickAmong(games, selected);
	const game = several ? (selected !== null || hosting ? picked : undefined) : games[0];
	const brief = room?.view.public === true;
	return {
		strip: several && hosting ? { picked: game } : null,
		lobby: {
			members: room === undefined ? (creating ? 1 : undefined) : room.view.players.length,
			recommended: !brief && game?.entry.recommended === true,
			pickedBy: room === undefined ? !creating : waitsForHost(room),
			brief,
		},
	};
}
