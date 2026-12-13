// The pluck as someone joins the room, as the production client plays it: as the room's view gains a
// member other than the player, a bot the host added included, while no game runs there, at the
// player's volume. A public room seats its own bots as people leave, so a bot arriving there is
// nobody joining, and plays nothing. Each `welcome` starts over from the members it gives, so that
// neither the player's own arrival nor those the room had as it opened again play it. The file is
// fetched as the room welcomes the player.
import type { RoomConnection, RoomSnapshot } from '@partydita/core';
import type { GameSound } from '@partydita/game-kit';
import type { RoomPlayer, ServerMessage } from '@partydita/protocol';
import { followStay } from '../followStay';
import { BOT } from '../roomMembers';
import type { Rooms } from '../rooms';

/** The pluck's file. */
export const JOIN_SOUND = new URL('./join.mp3', import.meta.url).href;

/**
 * Whether `room` has someone other than the player whom `before`, its members as last seen, didn't
 * have, while no game runs there: in a public room, a person.
 */
export function someoneJoined(before: readonly RoomPlayer[], room: RoomSnapshot): boolean {
	if (room.view.game !== null) return false;
	const known = new Set(before.map(({ id }) => id));
	const seatsOwnBots = room.view.public === true;
	return room.view.players.some(
		({ id, platform }) => id !== room.you && !known.has(id) && !(seatsOwnBots && platform === BOT),
	);
}

export interface JoinSoundOptions {
	/** The stay the player is in, if any, whose room's arrivals play the pluck. */
	readonly rooms: Pick<Rooms, 'subscribe'>;
	/** The page's sound, which plays it at the player's volume. */
	readonly sound: GameSound;
}

/** For as long as the page lives. Returns the function that stops it. */
export function playOnJoin({ rooms, sound }: JoinSoundOptions): () => void {
	let heard: { readonly connection: RoomConnection; readonly stop: () => void } | undefined;
	// The room's members as last seen in this stay, since its latest `welcome`.
	let seen: readonly RoomPlayer[] | undefined;

	const hear = (connection: RoomConnection, message: ServerMessage): void => {
		const now = connection.state;
		if (now.phase !== 'in') return;
		const { players } = now.room.view;
		if (message.t === 'welcome') {
			sound.load([JOIN_SOUND]);
			seen = players;
			return;
		}
		// A view is replaced whole, so the same list is the same members: most messages, as the
		// walks, change nothing here.
		if (seen === undefined || players === seen) return;
		if (someoneJoined(seen, now.room)) sound.play(JOIN_SOUND);
		seen = players;
	};

	const stopStay = followStay(rooms, (_state, connection) => {
		if (heard?.connection === connection) return;
		heard?.stop();
		heard = undefined;
		seen = undefined;
		if (connection) {
			heard = { connection, stop: connection.onMessage((message) => hear(connection, message)) };
		}
	});

	return () => {
		stopStay();
		heard?.stop();
		heard = undefined;
	};
}
