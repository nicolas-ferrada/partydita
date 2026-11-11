// Whether the platform has an entry, where a player with no session signs in, whether it shows,
// and which room it says the player was invited to.
import type { Platform, SessionState } from '@partydita/core';
import type { RoomsState } from './rooms';

/**
 * Whether the platform has an entry: a player with no session signs in there, rather than the
 * platform signing them in by itself, as Discord's Activity does.
 */
export function hasEntry(identity: Platform['identity']): boolean {
	return identity.available && identity.entry.available;
}

/**
 * Whether the entry shows: the platform signs a player in on one, and there's no session. A session
 * kept on the device counts from the first screen on, so the entry never shows before the plaza
 * for a player who's in, and comes back once their session is forgotten.
 */
export function showsEntry(identity: Platform['identity'], session: SessionState): boolean {
	return hasEntry(identity) && session === null;
}

/**
 * The code of the room the page's link invites the player to, while it waits for them to get in:
 * none once that way in has gone, as after a session that ended, which the link doesn't open again.
 */
export function invitedRoom(rooms: RoomsState): string | undefined {
	return rooms.kind === 'waiting' ? rooms.code : undefined;
}
