// Where a room's socket is: its path, from the room, a ticket and where the player plays, or a
// stream screen's.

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
	return socketPath(roomId, new URLSearchParams({ ticket, platform }));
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
