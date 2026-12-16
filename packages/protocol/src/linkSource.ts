// Where the link that brought a player came from, as the client tells the server, with where they
// play: as they accept the terms and on every room socket. The client reads it once, as the page
// starts, and keeps it in memory only. The server maps it to the sources it counts.
import type { RoomPlatform } from './roomSocket';

/** The query parameter a link's source travels in: in the page's address and on the room's socket. */
export const FROM_PARAM = 'from';

/** The source the app's own invite links say (`roomLink`). */
export const INVITE_SOURCE = 'invite';

/** The most characters of a source the client sends. */
export const LINK_SOURCE_MAX_LENGTH = 32;

/**
 * A link's source as the client sends it: in lowercase, with anything but `a` to `z`, digits and
 * `-` dropped, and cut to `LINK_SOURCE_MAX_LENGTH`. Undefined where there's none, or nothing is left.
 */
export function linkSource(raw: string | null | undefined): string | undefined {
	if (raw === null || raw === undefined) return undefined;
	const source = raw
		.toLowerCase()
		.replace(/[^a-z0-9-]/g, '')
		.slice(0, LINK_SOURCE_MAX_LENGTH);
	return source === '' ? undefined : source;
}

/**
 * Where a player plays and the source of the link that brought them, as the requests that accept
 * the terms send it (`signInAsGuest`, `acceptPendingSignIn`). Both are optional to the server: one
 * that doesn't know them ignores them.
 */
export interface Arrival {
	readonly platform: RoomPlatform;
	/** The link's source (`linkSource`), left out where no link said one. */
	readonly from?: string;
}

/** The arrival on `platform` from a link whose source is `from`, left out where there's none. */
export function arrivalFrom(platform: RoomPlatform, from: string | undefined): Arrival {
	return from === undefined ? { platform } : { platform, from };
}
