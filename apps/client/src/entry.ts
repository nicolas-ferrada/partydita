// Whether the platform has an entry, where a player with no session signs in, and whether it shows.
import type { Platform, SessionState } from '@partydita/core';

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
