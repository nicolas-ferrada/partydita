// Where a room's socket is: its path, from the room, a ticket and where the player plays.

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
 * origin goes before it. A reconnection takes a new ticket and the same platform.
 */
export function roomSocketPath(roomId: string, ticket: string, platform: RoomPlatform): string {
	const query = new URLSearchParams({ ticket, platform });
	return `/api/rooms/${encodeURIComponent(roomId)}/ws?${query.toString()}`;
}
