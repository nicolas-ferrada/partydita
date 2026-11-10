// Where a room's socket is: its path, from the room, a ticket, where the player plays and whether
// they come back to the audience.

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
 * origin goes before it. A reconnection takes a new ticket and the same platform. `audience` is for
 * a player who was in the room's audience: they go back to it, never to a free place by surprise.
 */
export function roomSocketPath(
	roomId: string,
	ticket: string,
	platform: RoomPlatform,
	{ audience = false }: { readonly audience?: boolean } = {},
): string {
	const query = new URLSearchParams({ ticket, platform });
	if (audience) query.set('audience', '1');
	return `/api/rooms/${encodeURIComponent(roomId)}/ws?${query.toString()}`;
}
