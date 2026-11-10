// Where a room's socket is: its path, from the room, a ticket, where the player plays, whether their
// streamer mode is on and whether they come back to the audience, or a stream screen's.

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
 * origin goes before it. A reconnection takes a new ticket and the same platform. `live` says the
 * player's streamer mode is on. `audience` is for a player who was in the room's audience: they go
 * back to it, never to a free place by surprise.
 */
export function roomSocketPath(
	roomId: string,
	ticket: string,
	platform: RoomPlatform,
	{ live = false, audience = false }: { readonly live?: boolean; readonly audience?: boolean } = {},
): string {
	const query = new URLSearchParams({ ticket, platform });
	if (live) query.set('live', '1');
	if (audience) query.set('audience', '1');
	return socketPath(roomId, query);
}

/** What a stream screen's socket says it plays on, which nobody sees: a stream screen is no member. */
export const OBS_PLATFORM = 'obs';

/**
 * A stream screen's socket's path, with the watch ticket its ask gave (`getObsTicket`), relative
 * to the page's origin as `roomSocketPath`'s. It takes no session.
 */
export function obsSocketPath(roomId: string, ticket: string): string {
	return socketPath(roomId, new URLSearchParams({ ticket, platform: OBS_PLATFORM }));
}

function socketPath(roomId: string, query: URLSearchParams): string {
	return `/api/rooms/${encodeURIComponent(roomId)}/ws?${query.toString()}`;
}
