// Where a room's socket is: its path, from the room, a ticket, where the player plays, the source of
// the link that brought them, whether their streamer mode is on and whether they come back to the
// audience.
import { FROM_PARAM } from './linkSource';

/** Where a player plays, as the room shows it to the others. */
export const ROOM_PLATFORMS = [
	'web',
	'discord',
	'discord-desktop',
	'discord-mobile',
	'android',
	'ios',
	'windows',
	'macos',
	'linux',
] as const;

export type RoomPlatform = (typeof ROOM_PLATFORMS)[number];

/**
 * The socket's path, relative to the page's origin as every call is: the page's `wss:` (or `ws:`)
 * origin goes before it. A reconnection takes a new ticket and the same platform. `from` is the
 * source of the link that brought the player (`linkSource`), which the server only counts. `live`
 * says the player's streamer mode is on. `audience` is for a player who was in the room's audience:
 * they go back to it, never to a free place by surprise.
 */
export function roomSocketPath(
	roomId: string,
	ticket: string,
	platform: RoomPlatform,
	{
		from,
		live = false,
		audience = false,
	}: {
		readonly from?: string | undefined;
		readonly live?: boolean;
		readonly audience?: boolean;
	} = {},
): string {
	const query = new URLSearchParams({ ticket, platform });
	if (from !== undefined) query.set(FROM_PARAM, from);
	if (live) query.set('live', '1');
	if (audience) query.set('audience', '1');
	return `/api/rooms/${encodeURIComponent(roomId)}/ws?${query.toString()}`;
}
