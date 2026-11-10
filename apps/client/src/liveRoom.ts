// Whether a room is live, as its view says by who streams (`players[].live`, whose streamer mode is
// on or whose OBS is on air): while anyone in it does, the player included. And whether the player
// themselves streams there. When each starts and stops counting is the server's.
import type { RoomSnapshot } from '@partydita/core';

/** Whether anyone in the room streams, which makes it live. */
export function isLive(room: RoomSnapshot | undefined): boolean {
	return room?.view.players.some((player) => player.live === true) ?? false;
}

/** Whether the player themselves streams in the room. */
export function streamsHere(room: RoomSnapshot | undefined): boolean {
	return (
		room?.view.players.some((player) => player.id === room.you && player.live === true) ?? false
	);
}
